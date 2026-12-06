import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { MasteryEngine } from '../services/masteryEngine.js';
import { GeminiService } from '../services/gemini.js';
import { GamificationService } from '../services/gamification.js';

const router = Router();

// Load or generate topic learning workspace (Teach + Practice)
router.get('/topic/:topicId', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const topicId = req.params.topicId;

    const data = await MasteryEngine.getOrCreateTopicLessonAndQuestions(topicId, userId);

    // Fetch past attempts for this topic
    const pastAttempts = db.prepare(`
      SELECT q.question_text, qa.user_answer_json, qa.is_correct, qa.misconception_identified, qa.created_at
      FROM quiz_attempts qa
      JOIN quiz_questions q ON qa.question_id = q.id
      WHERE qa.user_id = ? AND qa.topic_id = ?
      ORDER BY qa.created_at DESC
      LIMIT 10
    `).all(userId, topicId);

    return res.json({
      ...data,
      pastAttempts: pastAttempts.map((a: any) => ({
        ...a,
        user_answer: JSON.parse(a.user_answer_json || '""')
      }))
    });
  } catch (err: any) {
    console.error('Learning topic load error:', err);
    return res.status(500).json({ error: err.message || 'Failed to load lesson' });
  }
});

// Evaluate learner answers (Evaluate + Reinforce + Retest + Mastery)
router.post('/evaluate', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { topicId, answers, customThreshold } = req.body;

    if (!topicId || !answers || !Array.isArray(answers)) {
      return res.status(400).json({ error: 'topicId and answers array are required' });
    }

    const threshold = customThreshold ? Number(customThreshold) : MasteryEngine.DEFAULT_MASTERY_THRESHOLD;

    const evaluationResult = await MasteryEngine.evaluateSubmission(
      {
        userId,
        topicId,
        answers
      },
      threshold
    );

    return res.json(evaluationResult);
  } catch (err: any) {
    console.error('Evaluate submission error:', err);
    return res.status(500).json({ error: err.message || 'Failed to evaluate answers' });
  }
});

// Socratic Doubt Solver: Instant tutor answer to student's question
router.post('/doubt', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { topicId, question } = req.body;

    if (!topicId || !question || !question.trim()) {
      return res.status(400).json({ error: 'topicId and question are required' });
    }

    const topic = db.prepare('SELECT title FROM topics WHERE id = ?').get(topicId) as any;
    const lesson = db.prepare('SELECT concept_summary, detailed_explanation FROM lessons WHERE topic_id = ?').get(topicId) as any;

    const topicTitle = topic?.title || 'Current Topic';
    const conceptSummary = lesson?.concept_summary || '';
    const detailedExplanation = lesson?.detailed_explanation || '';

    const answer = await GeminiService.solveDoubt(
      topicTitle,
      conceptSummary,
      detailedExplanation,
      question.trim(),
      userId
    );

    // Award +5 XP for active inquiry & curiosity
    const xpAwarded = GamificationService.awardXP(userId, 5, 'doubt_solved' as any, topicId);
    if (xpAwarded > 0) {
      GamificationService.recordDailyActivity(userId, xpAwarded, 3);
    }

    const user = db.prepare('SELECT xp, level, title FROM users WHERE id = ?').get(userId) as any;
    const levelInfo = GamificationService.getLevelInfo(user?.xp || 0);

    return res.json({
      answer,
      xpEarned: xpAwarded,
      totalXp: user?.xp || 0,
      levelInfo
    });
  } catch (err: any) {
    console.error('Doubt solver error:', err);
    return res.status(500).json({ error: err.message || 'Failed to answer doubt' });
  }
});

// Award XP for completing lesson reading
router.post('/complete-lesson', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { topicId } = req.body;
    if (!topicId) return res.status(400).json({ error: 'topicId is required' });

    const xpAwarded = GamificationService.awardXP(userId, 25, 'lesson_complete', topicId);
    if (xpAwarded > 0) {
      GamificationService.recordDailyActivity(userId, xpAwarded, 10);
    }

    const user = db.prepare('SELECT xp, level, title FROM users WHERE id = ?').get(userId) as any;
    const levelInfo = GamificationService.getLevelInfo(user?.xp || 0);

    return res.json({
      xpEarned: xpAwarded,
      totalXp: user?.xp || 0,
      levelInfo
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Mark topic for revision
router.post('/mark-revision', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const { topicId } = req.body;
    if (!topicId) return res.status(400).json({ error: 'topicId is required' });

    db.prepare("UPDATE topics SET mastery_status = 'needs_revision', updated_at = datetime('now') WHERE id = ?").run(topicId);

    return res.json({ message: 'Topic marked for revision' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
