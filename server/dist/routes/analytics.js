"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const db_js_1 = require("../db.js");
const auth_js_1 = require("../middleware/auth.js");
const gamification_js_1 = require("../services/gamification.js");
const router = (0, express_1.Router)();
// Dashboard summary analytics
router.get('/dashboard', auth_js_1.authMiddleware, (req, res) => {
    try {
        const userId = req.userId;
        // 1. User stats
        const user = db_js_1.db.prepare('SELECT id, name, email, current_streak, longest_streak, xp, level, title FROM users WHERE id = ?').get(userId);
        if (!user)
            return res.status(404).json({ error: 'User not found' });
        const levelInfo = gamification_js_1.GamificationService.getLevelInfo(user.xp || 0);
        // 2. Aggregate Topic Counts across all roadmaps
        const topicStats = db_js_1.db.prepare(`
      SELECT 
        count(t.id) as total_topics,
        sum(CASE WHEN t.mastery_status = 'mastered' THEN 1 ELSE 0 END) as mastered_topics,
        sum(CASE WHEN t.mastery_status = 'in_progress' THEN 1 ELSE 0 END) as in_progress_topics,
        sum(CASE WHEN t.mastery_status = 'needs_revision' THEN 1 ELSE 0 END) as needs_revision_topics,
        sum(CASE WHEN t.mastery_status = 'available' THEN 1 ELSE 0 END) as available_topics,
        sum(CASE WHEN t.mastery_status = 'locked' THEN 1 ELSE 0 END) as locked_topics
      FROM topics t
      JOIN roadmaps r ON t.roadmap_id = r.id
      WHERE r.user_id = ?
    `).get(userId);
        const totalTopics = topicStats?.total_topics || 0;
        const masteredTopics = topicStats?.mastered_topics || 0;
        const inProgressTopics = topicStats?.in_progress_topics || 0;
        const needsRevisionTopics = topicStats?.needs_revision_topics || 0;
        const syllabusCompletionPercent = totalTopics > 0 ? Math.round((masteredTopics / totalTopics) * 100) : 0;
        // 3. Quiz Performance & Accuracy
        const quizStats = db_js_1.db.prepare(`
      SELECT 
        count(id) as total_attempts,
        sum(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) as correct_answers,
        avg(confidence_score) as avg_confidence
      FROM quiz_attempts
      WHERE user_id = ?
    `).get(userId);
        const totalAttempts = quizStats?.total_attempts || 0;
        const correctAnswers = quizStats?.correct_answers || 0;
        const accuracyPercent = totalAttempts > 0 ? Math.round((correctAnswers / totalAttempts) * 100) : 0;
        // 4. Study time & Activity history (last 7 days and last 30 days)
        const recentActivity = db_js_1.db.prepare(`
      SELECT activity_date, activities_count, xp_earned, minutes_spent
      FROM daily_streaks
      WHERE user_id = ?
      ORDER BY activity_date DESC
      LIMIT 14
    `).all(userId);
        const totalStudyMinutes = db_js_1.db.prepare(`
      SELECT sum(minutes_spent) as total_minutes
      FROM daily_streaks
      WHERE user_id = ?
    `).get(userId);
        // 5. Active Roadmaps
        const activeRoadmaps = db_js_1.db.prepare(`
      SELECT r.id, r.title, r.subject, r.deadline_date, r.daily_study_minutes, r.status, r.current_pace_status,
        (SELECT count(*) FROM topics t WHERE t.roadmap_id = r.id) as total_topics,
        (SELECT count(*) FROM topics t WHERE t.roadmap_id = r.id AND t.mastery_status = 'mastered') as mastered_topics
      FROM roadmaps r
      WHERE r.user_id = ?
      ORDER BY r.updated_at DESC
      LIMIT 5
    `).all(userId);
        // 6. Recent Achievements
        const achievements = db_js_1.db.prepare(`
      SELECT badge_key, badge_name, badge_description, icon_name, unlocked_at
      FROM achievements
      WHERE user_id = ?
      ORDER BY unlocked_at DESC
      LIMIT 6
    `).all(userId);
        // 7. Recent Topics needing attention or available to continue
        const nextTopicToLearn = db_js_1.db.prepare(`
      SELECT t.id, t.title, t.estimated_minutes, t.difficulty, t.mastery_status, r.title as roadmap_title, r.id as roadmap_id
      FROM topics t
      JOIN roadmaps r ON t.roadmap_id = r.id
      WHERE r.user_id = ? AND t.mastery_status IN ('needs_revision', 'in_progress', 'available')
      ORDER BY 
        CASE t.mastery_status 
          WHEN 'needs_revision' THEN 1 
          WHEN 'in_progress' THEN 2 
          WHEN 'available' THEN 3 
          ELSE 4 
        END ASC,
        t.updated_at DESC
      LIMIT 1
    `).get(userId);
        return res.json({
            user: {
                id: user.id,
                name: user.name,
                email: user.email,
                currentStreak: user.current_streak,
                longestStreak: user.longest_streak,
                xp: user.xp,
                level: user.level,
                title: user.title,
                levelInfo
            },
            topicStats: {
                total: totalTopics,
                mastered: masteredTopics,
                inProgress: inProgressTopics,
                needsRevision: needsRevisionTopics,
                available: topicStats?.available_topics || 0,
                locked: topicStats?.locked_topics || 0,
                completionPercent: syllabusCompletionPercent
            },
            quizStats: {
                totalAttempts,
                correctAnswers,
                accuracyPercent
            },
            studyTime: {
                totalMinutes: totalStudyMinutes?.total_minutes || 0,
                totalHours: Math.round(((totalStudyMinutes?.total_minutes || 0) / 60) * 10) / 10
            },
            activityHistory: recentActivity.reverse(),
            activeRoadmaps: activeRoadmaps.map(r => ({
                ...r,
                progressPercent: r.total_topics > 0 ? Math.round((r.mastered_topics / r.total_topics) * 100) : 0
            })),
            achievements,
            nextTopicToLearn
        });
    }
    catch (err) {
        console.error('Analytics dashboard error:', err);
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
