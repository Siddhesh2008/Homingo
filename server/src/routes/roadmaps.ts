import { Router, Response } from 'express';
import { db } from '../db.js';
import { authMiddleware, AuthRequest } from '../middleware/auth.js';
import { GeminiService, UserPreferences } from '../services/gemini.js';
import { PaceEngine } from '../services/paceEngine.js';

const router = Router();

// Create new roadmap
router.post('/', authMiddleware, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const { subject, deadline_date, daily_study_minutes, source_material_id } = req.body;

    if (!subject || !subject.trim()) {
      return res.status(400).json({ error: 'Subject is required' });
    }

    if (!deadline_date) {
      return res.status(400).json({ error: 'Deadline date is required' });
    }

    // Fetch user preferences
    const prefStmt = db.prepare('SELECT * FROM user_preferences WHERE user_id = ?');
    const userPref = (prefStmt.get(userId) || {}) as unknown as UserPreferences;

    // Check if source material text is provided
    let extractedText: string | undefined = undefined;
    if (source_material_id) {
      const mat = db.prepare('SELECT extracted_text FROM uploaded_materials WHERE id = ? AND user_id = ?').get(source_material_id, userId) as any;
      if (mat) {
        extractedText = mat.extracted_text;
      }
    }

    // Call Gemini to generate structured roadmap
    const generatedRoadmap = await GeminiService.generateRoadmap(subject.trim(), userPref, extractedText, userId);

    const roadmapId = `rdm_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const studyMins = Number(daily_study_minutes) || userPref.daily_study_minutes || 30;

    // Insert roadmap
    db.prepare(`
      INSERT INTO roadmaps (
        id, user_id, title, subject, description, source_material_id, 
        deadline_date, daily_study_minutes, status, current_pace_status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', 'on_track')
    `).run(
      roadmapId,
      userId,
      generatedRoadmap.title || `${subject.trim()} Mastery Roadmap`,
      subject.trim(),
      generatedRoadmap.description || '',
      source_material_id || null,
      deadline_date,
      studyMins
    );

    // Insert modules & topics
    let isFirstTopic = true;
    for (let mIdx = 0; mIdx < generatedRoadmap.modules.length; mIdx++) {
      const mod = generatedRoadmap.modules[mIdx];
      const moduleId = `mod_${Date.now()}_${mIdx}_${Math.random().toString(36).substring(2, 6)}`;

      db.prepare(`
        INSERT INTO modules (id, roadmap_id, title, description, order_index, status)
        VALUES (?, ?, ?, ?, ?, 'available')
      `).run(moduleId, roadmapId, mod.title, mod.description || '', mIdx);

      if (mod.topics && Array.isArray(mod.topics)) {
        for (let tIdx = 0; tIdx < mod.topics.length; tIdx++) {
          const top = mod.topics[tIdx];
          const topicId = `top_${Date.now()}_${mIdx}_${tIdx}_${Math.random().toString(36).substring(2, 6)}`;
          
          // First topic of the very first module is unlocked and available immediately
          const initialStatus = isFirstTopic ? 'available' : 'locked';
          isFirstTopic = false;

          db.prepare(`
            INSERT INTO topics (
              id, module_id, roadmap_id, title, description, order_index, 
              estimated_minutes, difficulty, prerequisites_json, learning_objectives_json, mastery_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `).run(
            topicId,
            moduleId,
            roadmapId,
            top.title,
            top.description || '',
            tIdx,
            top.estimated_minutes || 25,
            top.difficulty || 'medium',
            JSON.stringify(top.prerequisites || []),
            JSON.stringify(top.learning_objectives || []),
            initialStatus
          );
        }
      }
    }

    // Calculate initial adaptive pace
    const paceResult = PaceEngine.calculateRoadmapPace(roadmapId);

    return res.status(201).json({
      message: 'Roadmap generated successfully',
      roadmapId,
      roadmap: {
        id: roadmapId,
        title: generatedRoadmap.title,
        subject: subject.trim(),
        deadline_date,
        daily_study_minutes: studyMins,
        paceResult
      }
    });
  } catch (err: any) {
    console.error('Create roadmap error:', err);
    return res.status(500).json({ error: err.message || 'Failed to create learning roadmap' });
  }
});

// List all user roadmaps
router.get('/', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const roadmaps = db.prepare(`
      SELECT r.*, 
        (SELECT count(*) FROM topics t WHERE t.roadmap_id = r.id) as total_topics,
        (SELECT count(*) FROM topics t WHERE t.roadmap_id = r.id AND t.mastery_status = 'mastered') as mastered_topics,
        (SELECT count(*) FROM topics t WHERE t.roadmap_id = r.id AND t.mastery_status = 'in_progress') as in_progress_topics,
        (SELECT count(*) FROM topics t WHERE t.roadmap_id = r.id AND t.mastery_status = 'needs_revision') as needs_revision_topics
      FROM roadmaps r
      WHERE r.user_id = ?
      ORDER BY r.created_at DESC
    `).all(userId) as any[];

    const enriched = roadmaps.map(r => {
      let paceData = {};
      try {
        paceData = r.pace_metadata_json ? JSON.parse(r.pace_metadata_json) : {};
      } catch (e) {}

      const total = r.total_topics || 0;
      const mastered = r.mastered_topics || 0;
      const progressPercent = total > 0 ? Math.round((mastered / total) * 100) : 0;

      return {
        ...r,
        progressPercent,
        paceData
      };
    });

    return res.json(enriched);
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Get detailed roadmap with modules and topics
router.get('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const roadmapId = req.params.id;

    const roadmap = db.prepare('SELECT * FROM roadmaps WHERE id = ? AND user_id = ?').get(roadmapId, userId) as any;
    if (!roadmap) return res.status(404).json({ error: 'Roadmap not found' });

    // Calculate current pace dynamically to reflect real-time date and mastery changes
    const paceResult = PaceEngine.calculateRoadmapPace(roadmapId);

    // Fetch modules
    const modules = db.prepare('SELECT * FROM modules WHERE roadmap_id = ? ORDER BY order_index ASC').all(roadmapId) as any[];

    // Fetch topics
    const topics = db.prepare('SELECT * FROM topics WHERE roadmap_id = ? ORDER BY order_index ASC').all(roadmapId) as any[];

    const modulesWithTopics = modules.map(m => {
      const modTopics = topics
        .filter(t => t.module_id === m.id)
        .map(t => ({
          ...t,
          prerequisites: JSON.parse(t.prerequisites_json || '[]'),
          learning_objectives: JSON.parse(t.learning_objectives_json || '[]')
        }));
      return {
        ...m,
        topics: modTopics
      };
    });

    return res.json({
      ...roadmap,
      paceResult,
      modules: modulesWithTopics
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Update Roadmap (deadline, daily study minutes, status)
router.put('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const roadmapId = req.params.id;
    const { deadline_date, daily_study_minutes, status, title } = req.body;

    const roadmap = db.prepare('SELECT * FROM roadmaps WHERE id = ? AND user_id = ?').get(roadmapId, userId) as any;
    if (!roadmap) return res.status(404).json({ error: 'Roadmap not found' });

    const newDeadline = deadline_date || roadmap.deadline_date;
    const newMinutes = daily_study_minutes ? Number(daily_study_minutes) : roadmap.daily_study_minutes;
    const newStatus = status || roadmap.status;
    const newTitle = title || roadmap.title;

    db.prepare(`
      UPDATE roadmaps 
      SET deadline_date = ?, daily_study_minutes = ?, status = ?, title = ?, updated_at = datetime('now')
      WHERE id = ?
    `).run(newDeadline, newMinutes, newStatus, newTitle, roadmapId);

    // Recalculate adaptive pace with new deadline / daily minutes
    const paceResult = PaceEngine.calculateRoadmapPace(roadmapId);

    return res.json({
      message: 'Roadmap updated successfully',
      paceResult
    });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

// Delete roadmap
router.delete('/:id', authMiddleware, (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const roadmapId = req.params.id;

    const resDelete = db.prepare('DELETE FROM roadmaps WHERE id = ? AND user_id = ?').run(roadmapId, userId);
    if (resDelete.changes === 0) return res.status(404).json({ error: 'Roadmap not found' });

    return res.json({ message: 'Roadmap deleted successfully' });
  } catch (err: any) {
    return res.status(500).json({ error: err.message });
  }
});

export default router;
