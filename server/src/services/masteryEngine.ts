import { db } from '../db.js';
import { GeminiService, UserPreferences } from './gemini.js';
import { GamificationService } from './gamification.js';

export interface EvaluationSubmission {
  userId: string;
  topicId: string;
  answers: {
    questionId: string;
    userAnswer: any;
  }[];
}

export interface MasteryEvaluationResponse {
  topicId: string;
  scorePercentage: number;
  isMastered: boolean;
  masteryThreshold: number;
  totalQuestions: number;
  correctCount: number;
  feedbackSummary: string;
  detailedResults: {
    questionId: string;
    isCorrect: boolean;
    feedback: string;
    misconception?: string;
  }[];
  needsReinforcement: boolean;
  reinforcementData?: {
    alternative_explanation: string;
    simpler_analogy: string;
    targeted_questions: any[];
  };
  xpEarned: number;
  nextAvailableTopicId?: string;
}

export class MasteryEngine {
  public static DEFAULT_MASTERY_THRESHOLD = 80; // 80% default threshold

  /**
   * Ensures a topic has an active lesson and initial practice questions generated.
   * If not already cached/stored in SQLite, calls GeminiService to create them.
   */
  public static async getOrCreateTopicLessonAndQuestions(topicId: string, userId: string) {
    // 1. Fetch topic, module, and roadmap info
    const topicStmt = db.prepare(`
      SELECT t.*, m.title as module_title, r.subject, r.user_id as roadmap_owner
      FROM topics t
      JOIN modules m ON t.module_id = m.id
      JOIN roadmaps r ON t.roadmap_id = r.id
      WHERE t.id = ?
    `);
    const topic = topicStmt.get(topicId) as any;
    if (!topic) throw new Error(`Topic ${topicId} not found`);

    // Fetch user preferences
    const prefStmt = db.prepare('SELECT * FROM user_preferences WHERE user_id = ?');
    const userPref = (prefStmt.get(userId) || {}) as unknown as UserPreferences;

    // Check if lesson exists
    const lessonStmt = db.prepare('SELECT * FROM lessons WHERE topic_id = ?');
    let lessonRow = lessonStmt.get(topicId) as any;

    if (!lessonRow) {
      // Generate with Gemini
      const generatedLesson = await GeminiService.generateLesson(
        topic.title,
        topic.description || topic.title,
        topic.subject,
        userPref,
        userId
      );

      const lessonId = `les_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      const insertLesson = db.prepare(`
        INSERT INTO lessons (
          id, topic_id, title, concept_summary, detailed_explanation, 
          key_takeaways_json, real_world_examples_json, analogies_json, common_misconceptions_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `);
      insertLesson.run(
        lessonId,
        topicId,
        topic.title,
        generatedLesson.concept_summary,
        generatedLesson.detailed_explanation,
        JSON.stringify(generatedLesson.key_takeaways || []),
        JSON.stringify(generatedLesson.real_world_examples || []),
        JSON.stringify(generatedLesson.analogies || []),
        JSON.stringify(generatedLesson.common_misconceptions || [])
      );

      lessonRow = {
        id: lessonId,
        topic_id: topicId,
        title: topic.title,
        concept_summary: generatedLesson.concept_summary,
        detailed_explanation: generatedLesson.detailed_explanation,
        key_takeaways_json: JSON.stringify(generatedLesson.key_takeaways || []),
        real_world_examples_json: JSON.stringify(generatedLesson.real_world_examples || []),
        analogies_json: JSON.stringify(generatedLesson.analogies || []),
        common_misconceptions_json: JSON.stringify(generatedLesson.common_misconceptions || [])
      };
    }

    // Check if questions exist
    const qStmt = db.prepare('SELECT * FROM quiz_questions WHERE topic_id = ? AND is_reinforcement = 0');
    let questions = qStmt.all(topicId) as any[];

    if (questions.length === 0) {
      // Parse lesson
      const parsedLesson = {
        concept_summary: lessonRow.concept_summary,
        detailed_explanation: lessonRow.detailed_explanation,
        key_takeaways: JSON.parse(lessonRow.key_takeaways_json || '[]'),
        real_world_examples: JSON.parse(lessonRow.real_world_examples_json || '[]'),
        analogies: JSON.parse(lessonRow.analogies_json || '[]'),
        common_misconceptions: JSON.parse(lessonRow.common_misconceptions_json || '[]')
      };

      const generatedQuestions = await GeminiService.generatePracticeQuestions(
        topic.title,
        parsedLesson,
        4,
        userPref,
        userId
      );

      const insertQ = db.prepare(`
        INSERT INTO quiz_questions (
          id, topic_id, question_text, question_type, options_json, 
          correct_answer_json, explanation, difficulty, targeted_concept, is_reinforcement
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
      `);

      for (const q of generatedQuestions) {
        const qId = `q_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        insertQ.run(
          qId,
          topicId,
          q.question_text,
          q.question_type,
          JSON.stringify(q.options || []),
          JSON.stringify(q.correct_answer),
          q.explanation,
          q.difficulty || 'medium',
          q.targeted_concept || topic.title
        );
      }

      questions = qStmt.all(topicId) as any[];
    }

    // If topic was locked, mark available or in_progress
    if (topic.mastery_status === 'locked' || topic.mastery_status === 'available') {
      db.prepare("UPDATE topics SET mastery_status = 'in_progress', updated_at = datetime('now') WHERE id = ?").run(topicId);
    }

    return {
      topic,
      lesson: {
        id: lessonRow.id,
        title: lessonRow.title,
        concept_summary: lessonRow.concept_summary,
        detailed_explanation: lessonRow.detailed_explanation,
        key_takeaways: JSON.parse(lessonRow.key_takeaways_json || '[]'),
        real_world_examples: JSON.parse(lessonRow.real_world_examples_json || '[]'),
        analogies: JSON.parse(lessonRow.analogies_json || '[]'),
        common_misconceptions: JSON.parse(lessonRow.common_misconceptions_json || '[]')
      },
      questions: questions.map(q => ({
        id: q.id,
        question_text: q.question_text,
        question_type: q.question_type,
        options: JSON.parse(q.options_json || '[]'),
        difficulty: q.difficulty,
        targeted_concept: q.targeted_concept,
        is_reinforcement: q.is_reinforcement === 1
        // correct_answer and explanation omitted to prevent cheating until evaluation!
      }))
    };
  }

  /**
   * Evaluates student submission, calculates score, updates mastery state, unlocks next topic if mastered,
   * or triggers Step 4 Reinforcement if below threshold.
   */
  public static async evaluateSubmission(
    submission: EvaluationSubmission,
    masteryThreshold = MasteryEngine.DEFAULT_MASTERY_THRESHOLD
  ): Promise<MasteryEvaluationResponse> {
    const { userId, topicId, answers } = submission;

    // Fetch topic & user preferences
    const topicStmt = db.prepare('SELECT * FROM topics WHERE id = ?');
    const topic = topicStmt.get(topicId) as any;
    if (!topic) throw new Error(`Topic ${topicId} not found`);

    const prefStmt = db.prepare('SELECT * FROM user_preferences WHERE user_id = ?');
    const userPref = (prefStmt.get(userId) || {}) as unknown as UserPreferences;

    const detailedResults: {
      questionId: string;
      isCorrect: boolean;
      feedback: string;
      misconception?: string;
    }[] = [];

    let correctCount = 0;
    let primaryMisconception = '';
    let firstFailedQuestion: any = null;

    const qStmt = db.prepare('SELECT * FROM quiz_questions WHERE id = ?');
    const insertAttempt = db.prepare(`
      INSERT INTO quiz_attempts (
        id, user_id, topic_id, question_id, user_answer_json,
        is_correct, confidence_score, misconception_identified, reinforcement_feedback, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `);

    for (const item of answers) {
      const qRow = qStmt.get(item.questionId) as any;
      if (!qRow) continue;

      const questionObj = {
        question_text: qRow.question_text,
        question_type: qRow.question_type,
        options: JSON.parse(qRow.options_json || '[]'),
        correct_answer: JSON.parse(qRow.correct_answer_json),
        explanation: qRow.explanation,
        difficulty: qRow.difficulty,
        targeted_concept: qRow.targeted_concept
      };

      const evalRes = await GeminiService.evaluateAnswer(questionObj, item.userAnswer, topic.title, userId);

      if (evalRes.is_correct) {
        correctCount++;
      } else {
        if (!primaryMisconception && evalRes.misconception_identified) {
          primaryMisconception = evalRes.misconception_identified;
        }
        if (!firstFailedQuestion) {
          firstFailedQuestion = questionObj;
        }
      }

      detailedResults.push({
        questionId: item.questionId,
        isCorrect: evalRes.is_correct,
        feedback: evalRes.feedback,
        misconception: evalRes.misconception_identified
      });

      const attemptId = `att_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
      insertAttempt.run(
        attemptId,
        userId,
        topicId,
        item.questionId,
        JSON.stringify(item.userAnswer),
        evalRes.is_correct ? 1 : 0,
        evalRes.score_awarded / 100,
        evalRes.misconception_identified || null,
        evalRes.reinforcement_tip || null
      );
    }

    const totalQuestions = answers.length;
    const scorePercentage = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
    const isMastered = scorePercentage >= masteryThreshold;

    let xpEarned = 0;
    let reinforcementData: any = undefined;
    let nextAvailableTopicId: string | undefined;

    // STEP 6: Update mastery state in database
    const newAttempts = (topic.total_attempts || 0) + 1;
    let newStatus = topic.mastery_status;

    if (isMastered) {
      newStatus = 'mastered';
      // Award XP for mastering topic
      xpEarned += GamificationService.awardXP(userId, 50, 'topic_mastered', topicId);
      // Award XP for each correct answer (anti-exploit handled inside GamificationService)
      xpEarned += GamificationService.awardXP(userId, correctCount * 10, 'quiz_correct', topicId);

      // Record daily streak activity
      GamificationService.recordDailyActivity(userId, xpEarned, topic.estimated_minutes || 20);

      // Unlock next topic in roadmap!
      nextAvailableTopicId = this.unlockNextTopic(topic.roadmap_id, topic.id);
    } else {
      // STEP 4: REINFORCE
      newStatus = 'needs_revision';
      xpEarned += GamificationService.awardXP(userId, correctCount * 5, 'quiz_correct', topicId);
      GamificationService.recordDailyActivity(userId, xpEarned, 10);

      // Generate reinforcement mini-lesson with fresh questions targeting weak point
      reinforcementData = await GeminiService.generateReinforcement(
        topic.title,
        primaryMisconception || 'Misunderstanding core concept under testing constraints',
        firstFailedQuestion,
        userPref,
        userId
      );

      // Store fresh reinforcement questions into quiz_questions table so learner can retest (Step 5)
      if (reinforcementData.targeted_questions && Array.isArray(reinforcementData.targeted_questions)) {
        const insertReinfQ = db.prepare(`
          INSERT INTO quiz_questions (
            id, topic_id, question_text, question_type, options_json, 
            correct_answer_json, explanation, difficulty, targeted_concept, is_reinforcement
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
        `);
        for (const rq of reinforcementData.targeted_questions) {
          const rqId = `rq_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
          insertReinfQ.run(
            rqId,
            topicId,
            rq.question_text,
            rq.question_type,
            JSON.stringify(rq.options || []),
            JSON.stringify(rq.correct_answer),
            rq.explanation,
            rq.difficulty || 'beginner',
            rq.targeted_concept || topic.title
          );
        }
      }
    }

    // Update topic record
    db.prepare(`
      UPDATE topics 
      SET mastery_status = ?, mastery_score = ?, total_attempts = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(newStatus, scorePercentage, newAttempts, topicId);

    // Record history
    const historyId = `hist_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    db.prepare(`
      INSERT INTO topic_mastery_history (
        id, user_id, topic_id, mastery_score, status, questions_answered, questions_correct, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, datetime('now'))
    `).run(historyId, userId, topicId, scorePercentage, newStatus, totalQuestions, correctCount);

    return {
      topicId,
      scorePercentage,
      isMastered,
      masteryThreshold,
      totalQuestions,
      correctCount,
      feedbackSummary: isMastered
        ? `Incredible mastery! You scored ${scorePercentage}% (Threshold: ${masteryThreshold}%). Concept unlocked.`
        : `Score: ${scorePercentage}%. Mastery threshold is ${masteryThreshold}%. Let's review the misconception and reinforce.`,
      detailedResults,
      needsReinforcement: !isMastered,
      reinforcementData,
      xpEarned,
      nextAvailableTopicId
    };
  }

  /**
   * Unlocks the subsequent topic in roadmap sequence
   */
  private static unlockNextTopic(roadmapId: string, currentTopicId: string): string | undefined {
    const topicsStmt = db.prepare(`
      SELECT t.id, t.mastery_status, m.order_index as module_order, t.order_index as topic_order
      FROM topics t
      JOIN modules m ON t.module_id = m.id
      WHERE t.roadmap_id = ?
      ORDER BY m.order_index ASC, t.order_index ASC
    `);
    const allTopics = topicsStmt.all(roadmapId) as any[];

    const currentIndex = allTopics.findIndex(t => t.id === currentTopicId);
    if (currentIndex >= 0 && currentIndex + 1 < allTopics.length) {
      const nextTopic = allTopics[currentIndex + 1];
      if (nextTopic.mastery_status === 'locked') {
        db.prepare("UPDATE topics SET mastery_status = 'available', updated_at = datetime('now') WHERE id = ?").run(nextTopic.id);
      }
      return nextTopic.id;
    }
    return undefined;
  }
}
