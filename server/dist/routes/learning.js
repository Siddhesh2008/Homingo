"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_js_1 = require("../db.js");
const auth_js_1 = require("../middleware/auth.js");
const masteryEngine_js_1 = require("../services/masteryEngine.js");
const gemini_js_1 = require("../services/gemini.js");
const gamification_js_1 = require("../services/gamification.js");
const router = (0, express_1.Router)();
// Load or generate topic learning workspace (Teach + Practice)
router.get('/topic/:topicId', auth_js_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const topicId = req.params.topicId;
        const data = await masteryEngine_js_1.MasteryEngine.getOrCreateTopicLessonAndQuestions(topicId, userId);
        // Fetch past attempts for this topic
        const pastAttempts = db_js_1.db.prepare(`
      SELECT q.question_text, qa.user_answer_json, qa.is_correct, qa.misconception_identified, qa.created_at
      FROM quiz_attempts qa
      JOIN quiz_questions q ON qa.question_id = q.id
      WHERE qa.user_id = ? AND qa.topic_id = ?
      ORDER BY qa.created_at DESC
      LIMIT 10
    `).all(userId, topicId);
        return res.json({
            ...data,
            pastAttempts: pastAttempts.map((a) => ({
                ...a,
                user_answer: JSON.parse(a.user_answer_json || '""')
            }))
        });
    }
    catch (err) {
        console.error('Learning topic load error:', err);
        return res.status(500).json({ error: err.message || 'Failed to load lesson' });
    }
});
// Evaluate learner answers (Evaluate + Reinforce + Retest + Mastery)
router.post('/evaluate', auth_js_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const { topicId, answers, customThreshold } = req.body;
        if (!topicId || !answers || !Array.isArray(answers)) {
            return res.status(400).json({ error: 'topicId and answers array are required' });
        }
        const threshold = customThreshold ? Number(customThreshold) : masteryEngine_js_1.MasteryEngine.DEFAULT_MASTERY_THRESHOLD;
        const evaluationResult = await masteryEngine_js_1.MasteryEngine.evaluateSubmission({
            userId,
            topicId,
            answers
        }, threshold);
        return res.json(evaluationResult);
    }
    catch (err) {
        console.error('Evaluate submission error:', err);
        return res.status(500).json({ error: err.message || 'Failed to evaluate answers' });
    }
});
// Socratic Doubt Solver: Instant tutor answer to student's question
router.post('/doubt', auth_js_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const { topicId, question } = req.body;
        if (!topicId || !question || !question.trim()) {
            return res.status(400).json({ error: 'topicId and question are required' });
        }
        const topic = db_js_1.db.prepare('SELECT title FROM topics WHERE id = ?').get(topicId);
        const lesson = db_js_1.db.prepare('SELECT concept_summary, detailed_explanation FROM lessons WHERE topic_id = ?').get(topicId);
        const topicTitle = topic?.title || 'Current Topic';
        const conceptSummary = lesson?.concept_summary || '';
        const detailedExplanation = lesson?.detailed_explanation || '';
        const answer = await gemini_js_1.GeminiService.solveDoubt(topicTitle, conceptSummary, detailedExplanation, question.trim(), userId);
        // Award +5 XP for active inquiry & curiosity
        const xpAwarded = gamification_js_1.GamificationService.awardXP(userId, 5, 'doubt_solved', topicId);
        if (xpAwarded > 0) {
            gamification_js_1.GamificationService.recordDailyActivity(userId, xpAwarded, 3);
        }
        const user = db_js_1.db.prepare('SELECT xp, level, title FROM users WHERE id = ?').get(userId);
        const levelInfo = gamification_js_1.GamificationService.getLevelInfo(user?.xp || 0);
        return res.json({
            answer,
            xpEarned: xpAwarded,
            totalXp: user?.xp || 0,
            levelInfo
        });
    }
    catch (err) {
        console.error('Doubt solver error:', err);
        return res.status(500).json({ error: err.message || 'Failed to answer doubt' });
    }
});
// Award XP for completing lesson reading
router.post('/complete-lesson', auth_js_1.authMiddleware, (req, res) => {
    try {
        const userId = req.userId;
        const { topicId } = req.body;
        if (!topicId)
            return res.status(400).json({ error: 'topicId is required' });
        const xpAwarded = gamification_js_1.GamificationService.awardXP(userId, 25, 'lesson_complete', topicId);
        if (xpAwarded > 0) {
            gamification_js_1.GamificationService.recordDailyActivity(userId, xpAwarded, 10);
        }
        const user = db_js_1.db.prepare('SELECT xp, level, title FROM users WHERE id = ?').get(userId);
        const levelInfo = gamification_js_1.GamificationService.getLevelInfo(user?.xp || 0);
        return res.json({
            xpEarned: xpAwarded,
            totalXp: user?.xp || 0,
            levelInfo
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
// Mark topic for revision
router.post('/mark-revision', auth_js_1.authMiddleware, (req, res) => {
    try {
        const { topicId } = req.body;
        if (!topicId)
            return res.status(400).json({ error: 'topicId is required' });
        db_js_1.db.prepare("UPDATE topics SET mastery_status = 'needs_revision', updated_at = datetime('now') WHERE id = ?").run(topicId);
        return res.json({ message: 'Topic marked for revision' });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
