"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.GamificationService = exports.BADGES = exports.LEVELS = void 0;
const db_js_1 = require("../db.js");
exports.LEVELS = [
    { level: 1, title: 'Curious Beginner', minXp: 0, maxXp: 150 },
    { level: 2, title: 'Knowledge Seeker', minXp: 150, maxXp: 350 },
    { level: 3, title: 'Quick Learner', minXp: 350, maxXp: 650 },
    { level: 4, title: 'Rising Scholar', minXp: 650, maxXp: 1100 },
    { level: 5, title: 'Concept Explorer', minXp: 1100, maxXp: 1700 },
    { level: 6, title: 'Skilled Thinker', minXp: 1700, maxXp: 2500 },
    { level: 7, title: 'Knowledge Master', minXp: 2500, maxXp: 3500 },
    { level: 8, title: 'Grand Scholar', minXp: 3500, maxXp: 4800 },
    { level: 9, title: 'Elite Intellectual', minXp: 4800, maxXp: 6500 },
    { level: 10, title: 'Legendary Mind', minXp: 6500, maxXp: 10000 },
];
exports.BADGES = [
    { key: 'first_concept', name: 'First Discovery', desc: 'Mastered your very first concept', icon: 'Sparkles' },
    { key: 'streak_3', name: 'Flame Ignited', desc: 'Maintained a 3-day learning streak', icon: 'Flame' },
    { key: 'streak_7', name: 'Unstoppable Habit', desc: 'Reached a 7-day learning streak', icon: 'Zap' },
    { key: 'streak_30', name: 'Master of Consistency', desc: 'Completed a 30-day streak milestone', icon: 'Award' },
    { key: 'perfect_quiz', name: 'Sharp Mind', desc: 'Scored 100% on a quiz on the first try', icon: 'CheckCircle' },
    { key: 'revision_hero', name: 'Persistent Scholar', desc: 'Turned a weak area into full mastery', icon: 'RefreshCw' },
    { key: 'night_owl', name: 'Deep Focus', desc: 'Spent over 60 minutes learning in a single day', icon: 'Clock' },
    { key: 'roadmap_conqueror', name: 'Curriculum Master', desc: 'Fully mastered an entire roadmap', icon: 'Trophy' }
];
class GamificationService {
    /**
     * Calculate level, title, and XP progress for a given total XP
     */
    static getLevelInfo(totalXp) {
        let current = exports.LEVELS[0];
        for (const lvl of exports.LEVELS) {
            if (totalXp >= lvl.minXp) {
                current = lvl;
            }
        }
        const range = current.maxXp - current.minXp;
        const earnedInRange = Math.max(0, totalXp - current.minXp);
        const progressPercent = Math.min(100, Math.round((earnedInRange / range) * 100));
        return {
            level: current.level,
            title: current.title,
            minXp: current.minXp,
            maxXp: current.maxXp,
            progressPercent,
            currentLevelXp: earnedInRange,
            neededForNextLevel: Math.max(0, current.maxXp - totalXp)
        };
    }
    /**
     * Anti-exploit XP Awarder
     * Prevents spamming repetitive submissions for the same resource
     */
    static awardXP(userId, amount, sourceType, referenceId) {
        if (amount <= 0)
            return 0;
        // Check anti-exploit for topic_mastered and lesson_complete:
        // A learner cannot be awarded XP for mastering the same topic twice!
        if (referenceId && (sourceType === 'topic_mastered' || sourceType === 'lesson_complete')) {
            const existing = db_js_1.db.prepare(`
        SELECT id FROM xp_transactions 
        WHERE user_id = ? AND source_type = ? AND reference_id = ?
      `).get(userId, sourceType, referenceId);
            if (existing) {
                // Already awarded XP for this exact milestone
                return 0;
            }
        }
        // Insert transaction
        const txId = `xp_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        db_js_1.db.prepare(`
      INSERT INTO xp_transactions (id, user_id, amount, source_type, reference_id, created_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
    `).run(txId, userId, amount, sourceType, referenceId || null);
        // Update user's aggregate XP, level and title
        const userStmt = db_js_1.db.prepare('SELECT xp FROM users WHERE id = ?');
        const user = userStmt.get(userId);
        const newTotalXp = (user?.xp || 0) + amount;
        const levelInfo = this.getLevelInfo(newTotalXp);
        db_js_1.db.prepare(`
      UPDATE users 
      SET xp = ?, level = ?, title = ?
      WHERE id = ?
    `).run(newTotalXp, levelInfo.level, levelInfo.title, userId);
        // Check if badges can be unlocked
        this.checkBadges(userId, newTotalXp);
        return amount;
    }
    /**
     * Records a meaningful learning activity and updates streak
     */
    static recordDailyActivity(userId, xpEarned, minutesSpent = 15) {
        const todayStr = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
        // 1. Insert or update daily_streaks table
        const existingDayStmt = db_js_1.db.prepare('SELECT * FROM daily_streaks WHERE user_id = ? AND activity_date = ?');
        const existingDay = existingDayStmt.get(userId, todayStr);
        if (existingDay) {
            db_js_1.db.prepare(`
        UPDATE daily_streaks 
        SET activities_count = activities_count + 1,
            xp_earned = xp_earned + ?,
            minutes_spent = minutes_spent + ?
        WHERE id = ?
      `).run(xpEarned, minutesSpent, existingDay.id);
        }
        else {
            const dayId = `strk_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
            db_js_1.db.prepare(`
        INSERT INTO daily_streaks (id, user_id, activity_date, activities_count, xp_earned, minutes_spent)
        VALUES (?, ?, ?, 1, ?, ?)
      `).run(dayId, userId, todayStr, xpEarned, minutesSpent);
        }
        // 2. Recalculate streak continuity
        const userStmt = db_js_1.db.prepare('SELECT current_streak, longest_streak, last_activity_date FROM users WHERE id = ?');
        const user = userStmt.get(userId);
        if (!user)
            return;
        let newCurrentStreak = user.current_streak || 0;
        let newLongestStreak = user.longest_streak || 0;
        const lastDateStr = user.last_activity_date;
        if (!lastDateStr) {
            // First ever activity!
            newCurrentStreak = 1;
        }
        else if (lastDateStr === todayStr) {
            // Already active today; streak stays same
        }
        else {
            const lastDate = new Date(lastDateStr);
            const today = new Date(todayStr);
            const diffTime = today.getTime() - lastDate.getTime();
            const diffDays = Math.round(diffTime / (1000 * 3600 * 24));
            if (diffDays === 1) {
                // Consecutive calendar day!
                newCurrentStreak += 1;
            }
            else if (diffDays > 1) {
                // Broken streak; reset to 1
                newCurrentStreak = 1;
            }
        }
        if (newCurrentStreak > newLongestStreak) {
            newLongestStreak = newCurrentStreak;
        }
        db_js_1.db.prepare(`
      UPDATE users 
      SET current_streak = ?, longest_streak = ?, last_activity_date = ?
      WHERE id = ?
    `).run(newCurrentStreak, newLongestStreak, todayStr, userId);
        // Check streak badges
        if (newCurrentStreak >= 3)
            this.unlockBadge(userId, 'streak_3');
        if (newCurrentStreak >= 7)
            this.unlockBadge(userId, 'streak_7');
        if (newCurrentStreak >= 30)
            this.unlockBadge(userId, 'streak_30');
    }
    /**
     * Unlock achievement badge if not already owned
     */
    static unlockBadge(userId, badgeKey) {
        const badgeDef = exports.BADGES.find(b => b.key === badgeKey);
        if (!badgeDef)
            return false;
        const existing = db_js_1.db.prepare('SELECT id FROM achievements WHERE user_id = ? AND badge_key = ?').get(userId, badgeKey);
        if (existing)
            return false;
        const id = `ach_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        db_js_1.db.prepare(`
      INSERT INTO achievements (id, user_id, badge_key, badge_name, badge_description, icon_name, unlocked_at)
      VALUES (?, ?, ?, ?, ?, ?, datetime('now'))
    `).run(id, userId, badgeDef.key, badgeDef.name, badgeDef.desc, badgeDef.icon);
        // Also award bonus XP for unlocking an achievement!
        this.awardXP(userId, 30, 'daily_goal', id);
        return true;
    }
    static checkBadges(userId, totalXp) {
        // Check first concept
        const masteredCount = db_js_1.db.prepare(`
      SELECT count(*) as cnt FROM topics t
      JOIN roadmaps r ON t.roadmap_id = r.id
      WHERE r.user_id = ? AND t.mastery_status = 'mastered'
    `).get(userId);
        if (masteredCount?.cnt >= 1) {
            this.unlockBadge(userId, 'first_concept');
        }
        // Check roadmap conqueror
        const totalTopicsInRoadmap = db_js_1.db.prepare(`
      SELECT r.id, count(t.id) as total, sum(CASE WHEN t.mastery_status = 'mastered' THEN 1 ELSE 0 END) as mastered
      FROM roadmaps r
      JOIN topics t ON r.id = t.roadmap_id
      WHERE r.user_id = ?
      GROUP BY r.id
    `).all(userId);
        for (const r of totalTopicsInRoadmap) {
            if (r.total > 0 && r.total === r.mastered) {
                this.unlockBadge(userId, 'roadmap_conqueror');
            }
        }
    }
}
exports.GamificationService = GamificationService;
