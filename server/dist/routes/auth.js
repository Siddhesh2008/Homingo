"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const db_js_1 = require("../db.js");
const auth_js_1 = require("../middleware/auth.js");
const gamification_js_1 = require("../services/gamification.js");
const gemini_js_1 = require("../services/gemini.js");
const router = (0, express_1.Router)();
// Signup
router.post('/signup', async (req, res) => {
    try {
        const { email, password, name } = req.body;
        if (!email || !password || !name) {
            return res.status(400).json({ error: 'Email, password, and name are required' });
        }
        const cleanEmail = email.trim().toLowerCase();
        const existing = db_js_1.db.prepare('SELECT id FROM users WHERE email = ?').get(cleanEmail);
        if (existing) {
            return res.status(400).json({ error: 'An account with this email already exists' });
        }
        const userId = `usr_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const passwordHash = await bcryptjs_1.default.hash(password, 10);
        // Insert user
        db_js_1.db.prepare(`
      INSERT INTO users (id, email, password_hash, name, current_streak, longest_streak, xp, level, title)
      VALUES (?, ?, ?, ?, 0, 0, 0, 1, 'Curious Beginner')
    `).run(userId, cleanEmail, passwordHash, name.trim());
        // Insert default user preferences
        db_js_1.db.prepare(`
      INSERT INTO user_preferences (user_id, preferred_difficulty, question_format, teaching_depth, learning_speed, explanation_language, daily_study_minutes)
      VALUES (?, 'intermediate', 'mixed', 'conceptual_practical', 'moderate', 'English', 30)
    `).run(userId);
        // Insert user settings
        db_js_1.db.prepare(`
      INSERT INTO user_settings (user_id, gemini_api_key, preferred_model, dark_mode)
      VALUES (?, '', 'gemini-2.5-flash', 0)
    `).run(userId);
        const token = (0, auth_js_1.generateToken)(userId);
        const levelInfo = gamification_js_1.GamificationService.getLevelInfo(0);
        return res.status(201).json({
            token,
            user: {
                id: userId,
                email: cleanEmail,
                name: name.trim(),
                currentStreak: 0,
                longestStreak: 0,
                xp: 0,
                level: levelInfo.level,
                title: levelInfo.title,
                levelInfo
            }
        });
    }
    catch (err) {
        console.error('Signup error:', err);
        return res.status(500).json({ error: err.message || 'Internal server error during signup' });
    }
});
// Login
router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Email and password are required' });
        }
        const cleanEmail = email.trim().toLowerCase();
        const user = db_js_1.db.prepare('SELECT * FROM users WHERE email = ?').get(cleanEmail);
        if (!user) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        const isValid = await bcryptjs_1.default.compare(password, user.password_hash);
        if (!isValid) {
            return res.status(401).json({ error: 'Invalid email or password' });
        }
        const token = (0, auth_js_1.generateToken)(user.id);
        const levelInfo = gamification_js_1.GamificationService.getLevelInfo(user.xp || 0);
        return res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                currentStreak: user.current_streak,
                longestStreak: user.longest_streak,
                xp: user.xp,
                level: user.level,
                title: user.title,
                levelInfo
            }
        });
    }
    catch (err) {
        console.error('Login error:', err);
        return res.status(500).json({ error: err.message || 'Internal server error during login' });
    }
});
// Demo / Instant Test Login (Great for quick evaluation)
router.post('/demo-login', async (req, res) => {
    try {
        const demoEmail = 'learner@c3tutor.ai';
        let user = db_js_1.db.prepare('SELECT * FROM users WHERE email = ?').get(demoEmail);
        if (!user) {
            const userId = `usr_demo_${Date.now()}`;
            const passwordHash = await bcryptjs_1.default.hash('Learner@123', 10);
            db_js_1.db.prepare(`
        INSERT INTO users (id, email, password_hash, name, current_streak, longest_streak, xp, level, title)
        VALUES (?, ?, ?, 'Alex Rivera', 3, 5, 420, 3, 'Quick Learner')
      `).run(userId, demoEmail, passwordHash);
            db_js_1.db.prepare(`
        INSERT INTO user_preferences (user_id, preferred_difficulty, question_format, teaching_depth, learning_speed, explanation_language, daily_study_minutes)
        VALUES (?, 'intermediate', 'mixed', 'conceptual_practical', 'moderate', 'English', 30)
      `).run(userId);
            db_js_1.db.prepare(`
        INSERT INTO user_settings (user_id, gemini_api_key, preferred_model, dark_mode)
        VALUES (?, '', 'gemini-2.5-flash', 0)
      `).run(userId);
            // Award initial badges
            gamification_js_1.GamificationService.unlockBadge(userId, 'first_concept');
            gamification_js_1.GamificationService.unlockBadge(userId, 'streak_3');
            // Create an initial active roadmap so user lands immediately in an active course!
            const roadmapId = `rdm_init_${Date.now()}`;
            const d = new Date();
            d.setDate(d.getDate() + 14);
            const deadlineStr = d.toISOString().split('T')[0];
            db_js_1.db.prepare(`
        INSERT INTO roadmaps (id, user_id, title, subject, description, deadline_date, daily_study_minutes, status, current_pace_status)
        VALUES (?, ?, 'AI & Linear Algebra Foundations', 'Linear Algebra', 'Foundational mathematics and vector algebra for modern machine learning systems.', ?, 30, 'active', 'on_track')
      `).run(roadmapId, userId, deadlineStr);
            const mod1Id = `mod_init_1_${Date.now()}`;
            db_js_1.db.prepare(`
        INSERT INTO modules (id, roadmap_id, title, description, order_index, status)
        VALUES (?, ?, 'Module 1: Vector Spaces & Transformations', 'Core concepts, scalar multiplication, and geometric intuition.', 0, 'available')
      `).run(mod1Id, roadmapId);
            const top1Id = `top_init_1_${Date.now()}`;
            db_js_1.db.prepare(`
        INSERT INTO topics (id, module_id, roadmap_id, title, description, order_index, estimated_minutes, difficulty, prerequisites_json, learning_objectives_json, mastery_status)
        VALUES (?, ?, ?, 'Vectors, Scalars, and Linear Combinations', 'Understanding what vectors represent geometrically and numerically.', 0, 20, 'beginner', '[]', '["Define scalars vs vectors", "Compute linear combinations", "Visualize vector addition"]', 'available')
      `).run(top1Id, mod1Id, roadmapId);
            const top2Id = `top_init_2_${Date.now()}`;
            db_js_1.db.prepare(`
        INSERT INTO topics (id, module_id, roadmap_id, title, description, order_index, estimated_minutes, difficulty, prerequisites_json, learning_objectives_json, mastery_status)
        VALUES (?, ?, ?, 'Dot Products and Matrix Multiplications', 'Transformations, projections, and matrix operations.', 1, 25, 'medium', '["Vectors, Scalars, and Linear Combinations"]', '["Calculate dot products", "Understand geometric projection"]', 'locked')
      `).run(top2Id, mod1Id, roadmapId);
            const mod2Id = `mod_init_2_${Date.now()}`;
            db_js_1.db.prepare(`
        INSERT INTO modules (id, roadmap_id, title, description, order_index, status)
        VALUES (?, ?, 'Module 2: Eigenvalues & Dimensionality', 'Decompositions, determinants, and principal component intuition.', 1, 'available')
      `).run(mod2Id, roadmapId);
            const top3Id = `top_init_3_${Date.now()}`;
            db_js_1.db.prepare(`
        INSERT INTO topics (id, module_id, roadmap_id, title, description, order_index, estimated_minutes, difficulty, prerequisites_json, learning_objectives_json, mastery_status)
        VALUES (?, ?, ?, 'Eigenvectors, Eigenvalues, and PCA', 'Why eigenvalues identify directional variance.', 0, 30, 'hard', '["Dot Products and Matrix Multiplications"]', '["Compute characteristic polynomial", "Understand PCA"]', 'locked')
      `).run(top3Id, mod2Id, roadmapId);
            user = db_js_1.db.prepare('SELECT * FROM users WHERE email = ?').get(demoEmail);
        }
        const token = (0, auth_js_1.generateToken)(user.id);
        const levelInfo = gamification_js_1.GamificationService.getLevelInfo(user.xp || 0);
        return res.json({
            token,
            user: {
                id: user.id,
                email: user.email,
                name: user.name,
                currentStreak: user.current_streak,
                longestStreak: user.longest_streak,
                xp: user.xp,
                level: user.level,
                title: user.title,
                levelInfo
            }
        });
    }
    catch (err) {
        console.error('Demo login error:', err);
        return res.status(500).json({ error: 'Demo login failed' });
    }
});
// Get Current User Profile & Gamification Stats
router.get('/me', auth_js_1.authMiddleware, (req, res) => {
    try {
        const user = db_js_1.db.prepare('SELECT id, email, name, current_streak, longest_streak, xp, level, title, created_at FROM users WHERE id = ?').get(req.userId);
        if (!user)
            return res.status(404).json({ error: 'User not found' });
        const preferences = db_js_1.db.prepare('SELECT * FROM user_preferences WHERE user_id = ?').get(req.userId);
        const settings = db_js_1.db.prepare('SELECT user_id, preferred_model, dark_mode, CASE WHEN gemini_api_key != "" THEN 1 ELSE 0 END as has_custom_key FROM user_settings WHERE user_id = ?').get(req.userId);
        const achievements = db_js_1.db.prepare('SELECT badge_key, badge_name, badge_description, icon_name, unlocked_at FROM achievements WHERE user_id = ? ORDER BY unlocked_at DESC').all(req.userId);
        const levelInfo = gamification_js_1.GamificationService.getLevelInfo(user.xp || 0);
        return res.json({
            user: {
                ...user,
                levelInfo
            },
            preferences: preferences || {},
            settings: settings || {},
            achievements: achievements || []
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
// Update Preferences (including Natural Language Instructions)
router.put('/preferences', auth_js_1.authMiddleware, async (req, res) => {
    try {
        const userId = req.userId;
        const { preferred_difficulty, question_format, teaching_depth, learning_speed, explanation_language, practice_frequency, daily_study_minutes, natural_language_instruction } = req.body;
        const current = (db_js_1.db.prepare('SELECT * FROM user_preferences WHERE user_id = ?').get(userId) || {});
        let updated = {
            preferred_difficulty: preferred_difficulty || current.preferred_difficulty || 'intermediate',
            question_format: question_format || current.question_format || 'mixed',
            teaching_depth: teaching_depth || current.teaching_depth || 'conceptual_practical',
            learning_speed: learning_speed || current.learning_speed || 'moderate',
            explanation_language: explanation_language || current.explanation_language || 'English',
            practice_frequency: practice_frequency || current.practice_frequency || 'balanced',
            daily_study_minutes: daily_study_minutes || current.daily_study_minutes || 30,
            natural_language_instruction: natural_language_instruction !== undefined ? natural_language_instruction : current.natural_language_instruction || ''
        };
        // If a natural language instruction was submitted, parse it with Gemini
        if (natural_language_instruction && natural_language_instruction.trim().length > 0) {
            const parsedUpdates = await gemini_js_1.GeminiService.parseNaturalLanguagePreferences(natural_language_instruction, current, userId);
            updated = { ...updated, ...parsedUpdates };
        }
        db_js_1.db.prepare(`
      INSERT INTO user_preferences (
        user_id, preferred_difficulty, question_format, teaching_depth, learning_speed, 
        explanation_language, practice_frequency, daily_study_minutes, natural_language_instruction, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        preferred_difficulty = excluded.preferred_difficulty,
        question_format = excluded.question_format,
        teaching_depth = excluded.teaching_depth,
        learning_speed = excluded.learning_speed,
        explanation_language = excluded.explanation_language,
        practice_frequency = excluded.practice_frequency,
        daily_study_minutes = excluded.daily_study_minutes,
        natural_language_instruction = excluded.natural_language_instruction,
        updated_at = datetime('now')
    `).run(userId, updated.preferred_difficulty, updated.question_format, updated.teaching_depth, updated.learning_speed, updated.explanation_language, updated.practice_frequency, updated.daily_study_minutes, updated.natural_language_instruction);
        return res.json({
            message: 'Preferences updated successfully',
            preferences: updated
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
// Update Settings (Gemini API Key, Model, Dark Mode)
router.put('/settings', auth_js_1.authMiddleware, (req, res) => {
    try {
        const userId = req.userId;
        const { gemini_api_key, preferred_model, dark_mode } = req.body;
        const current = (db_js_1.db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId) || {});
        const newKey = gemini_api_key !== undefined ? gemini_api_key.trim() : (current.gemini_api_key || '');
        const newModel = preferred_model || current.preferred_model || 'gemini-2.5-flash';
        const newDarkMode = dark_mode !== undefined ? (dark_mode ? 1 : 0) : (current.dark_mode || 0);
        db_js_1.db.prepare(`
      INSERT INTO user_settings (user_id, gemini_api_key, preferred_model, dark_mode, updated_at)
      VALUES (?, ?, ?, ?, datetime('now'))
      ON CONFLICT(user_id) DO UPDATE SET
        gemini_api_key = excluded.gemini_api_key,
        preferred_model = excluded.preferred_model,
        dark_mode = excluded.dark_mode,
        updated_at = datetime('now')
    `).run(userId, newKey, newModel, newDarkMode);
        return res.json({
            message: 'Settings updated successfully',
            settings: {
                preferred_model: newModel,
                dark_mode: newDarkMode,
                has_custom_key: newKey.length > 0
            }
        });
    }
    catch (err) {
        return res.status(500).json({ error: err.message });
    }
});
exports.default = router;
