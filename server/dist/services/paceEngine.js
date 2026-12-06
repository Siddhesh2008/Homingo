"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PaceEngine = void 0;
const db_js_1 = require("../db.js");
class PaceEngine {
    /**
     * Recalculates and stores the adaptive pace for a given roadmap
     */
    static calculateRoadmapPace(roadmapId) {
        // 1. Fetch roadmap
        const roadmapStmt = db_js_1.db.prepare(`
      SELECT r.*, up.learning_speed, up.daily_study_minutes as pref_daily_minutes
      FROM roadmaps r
      JOIN users u ON r.user_id = u.id
      LEFT JOIN user_preferences up ON u.id = up.user_id
      WHERE r.id = ?
    `);
        const roadmap = roadmapStmt.get(roadmapId);
        if (!roadmap) {
            throw new Error(`Roadmap ${roadmapId} not found`);
        }
        // 2. Fetch all topics for this roadmap
        const topicsStmt = db_js_1.db.prepare(`
      SELECT t.*, m.order_index as module_order
      FROM topics t
      JOIN modules m ON t.module_id = m.id
      WHERE t.roadmap_id = ?
      ORDER BY m.order_index ASC, t.order_index ASC
    `);
        const topics = topicsStmt.all(roadmapId);
        const totalTopics = topics.length;
        const masteredTopics = topics.filter(t => t.mastery_status === 'mastered').length;
        const inProgressTopics = topics.filter(t => t.mastery_status === 'in_progress').length;
        const needsRevisionTopics = topics.filter(t => t.mastery_status === 'needs_revision').length;
        const remainingTopics = totalTopics - masteredTopics;
        // 3. Time calculation
        const now = new Date();
        const deadline = new Date(roadmap.deadline_date);
        const msDiff = deadline.getTime() - now.getTime();
        // Round up days remaining, minimum 1 day
        const daysRemaining = Math.max(1, Math.ceil(msDiff / (1000 * 60 * 60 * 24)));
        const dailyStudyMinutes = roadmap.daily_study_minutes || 30;
        // 4. Calculate total estimated minutes remaining, factoring in topic difficulty & past struggles
        let totalEstimatedMinutesRemaining = 0;
        const uncompletedTopics = topics.filter(t => t.mastery_status !== 'mastered');
        for (const t of uncompletedTopics) {
            let baseMinutes = t.estimated_minutes || 25;
            // Difficulty multiplier
            if (t.difficulty === 'hard')
                baseMinutes *= 1.4;
            else if (t.difficulty === 'medium')
                baseMinutes *= 1.1;
            // Struggle multiplier if needs_revision or multiple attempts
            if (t.mastery_status === 'needs_revision' || (t.total_attempts && t.total_attempts > 1)) {
                baseMinutes *= 1.35; // extra reinforcement buffer
            }
            totalEstimatedMinutesRemaining += baseMinutes;
        }
        const totalMinutesAvailable = daysRemaining * dailyStudyMinutes;
        const requiredDailyMinutes = Math.round(totalEstimatedMinutesRemaining / daysRemaining);
        const targetTopicsPerDay = Math.max(1, Math.ceil(remainingTopics / daysRemaining));
        // 5. Determine Pace Status
        let paceStatus = 'on_track';
        let isUnrealistic = false;
        let unrealisticWarning;
        if (totalEstimatedMinutesRemaining === 0) {
            paceStatus = 'ahead';
        }
        else if (requiredDailyMinutes > dailyStudyMinutes * 2.5 || (daysRemaining <= 2 && remainingTopics > 8)) {
            paceStatus = 'unrealistic';
            isUnrealistic = true;
            unrealisticWarning = `Warning: To master the remaining ${remainingTopics} topics before ${roadmap.deadline_date.split('T')[0]}, you would need ~${requiredDailyMinutes} minutes/day, but your daily target is ${dailyStudyMinutes} mins. We recommend extending your deadline or prioritizing critical prerequisites.`;
        }
        else if (requiredDailyMinutes > dailyStudyMinutes * 1.25) {
            paceStatus = 'behind';
        }
        else if (masteredTopics / (totalTopics || 1) > (1 - (daysRemaining / Math.max(10, daysRemaining + 5)))) {
            paceStatus = 'ahead';
        }
        else {
            paceStatus = 'on_track';
        }
        // 6. Select Recommended Today Topics (prioritizing in-progress, needs-revision, and unblocked available)
        const todayTopicIds = [];
        let todayMinutes = 0;
        // First priority: topics that need revision
        for (const t of uncompletedTopics.filter(x => x.mastery_status === 'needs_revision')) {
            if (todayMinutes < dailyStudyMinutes) {
                todayTopicIds.push(t.id);
                todayMinutes += (t.estimated_minutes || 20);
            }
        }
        // Second priority: in-progress topics
        for (const t of uncompletedTopics.filter(x => x.mastery_status === 'in_progress')) {
            if (todayMinutes < dailyStudyMinutes && !todayTopicIds.includes(t.id)) {
                todayTopicIds.push(t.id);
                todayMinutes += (t.estimated_minutes || 20);
            }
        }
        // Third priority: available / next sequential topics
        for (const t of uncompletedTopics.filter(x => x.mastery_status === 'available')) {
            if (todayMinutes < dailyStudyMinutes && !todayTopicIds.includes(t.id)) {
                todayTopicIds.push(t.id);
                todayMinutes += (t.estimated_minutes || 20);
            }
        }
        // If still empty and there are remaining topics, pick the first uncompleted topic
        if (todayTopicIds.length === 0 && uncompletedTopics.length > 0) {
            todayTopicIds.push(uncompletedTopics[0].id);
            todayMinutes += (uncompletedTopics[0].estimated_minutes || 20);
        }
        // Calculate realistic estimated completion date
        const daysNeededAtCurrentDailyAllocation = Math.ceil(totalEstimatedMinutesRemaining / Math.max(15, dailyStudyMinutes));
        const estimatedCompDate = new Date();
        estimatedCompDate.setDate(estimatedCompDate.getDate() + daysNeededAtCurrentDailyAllocation);
        const estimatedCompletionDate = estimatedCompDate.toISOString().split('T')[0];
        let statusMessage = '';
        switch (paceStatus) {
            case 'ahead':
                statusMessage = `You are ahead of schedule! Excellent grasp of concepts. Keep going or take extra challenge quizzes.`;
                break;
            case 'on_track':
                statusMessage = `You are right on track to complete by your deadline (${roadmap.deadline_date.split('T')[0]}).`;
                break;
            case 'behind':
                statusMessage = `You have fallen slightly behind. Consider adding 15-20 extra minutes today to catch up.`;
                break;
            case 'unrealistic':
                statusMessage = `The current pace requires more study time than scheduled. Review high-yield topics first.`;
                break;
        }
        const result = {
            roadmapId,
            totalTopics,
            masteredTopics,
            inProgressTopics,
            remainingTopics,
            daysRemaining,
            dailyStudyMinutesAvailable: dailyStudyMinutes,
            requiredDailyMinutes,
            targetTopicsPerDay,
            paceStatus,
            statusMessage,
            estimatedCompletionDate,
            recommendedTodayTarget: {
                topicsCount: todayTopicIds.length,
                estimatedMinutes: todayMinutes,
                recommendedTopicIds: todayTopicIds,
                priorityNotice: needsRevisionTopics > 0 ? `${needsRevisionTopics} topic(s) flagged for revision` : undefined
            },
            isUnrealistic,
            unrealisticWarning
        };
        // Update roadmap with calculated pace metadata
        try {
            const updateStmt = db_js_1.db.prepare(`
        UPDATE roadmaps 
        SET current_pace_status = ?, pace_metadata_json = ?, updated_at = datetime('now')
        WHERE id = ?
      `);
            updateStmt.run(paceStatus, JSON.stringify(result), roadmapId);
        }
        catch (err) {
            console.error('Failed to update roadmap pace metadata:', err);
        }
        return result;
    }
}
exports.PaceEngine = PaceEngine;
