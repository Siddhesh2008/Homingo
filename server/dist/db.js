"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.db = void 0;
exports.initDatabase = initDatabase;
const node_sqlite_1 = require("node:sqlite");
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
// In packaged Electron, C3_DATA_DIR is set by the main process to appData/C3Tutor
// In dev or standalone node, fall back to process.cwd()
function resolveDbPath() {
    if (process.env.C3_DATA_DIR) {
        const dir = process.env.C3_DATA_DIR;
        if (!node_fs_1.default.existsSync(dir))
            node_fs_1.default.mkdirSync(dir, { recursive: true });
        return node_path_1.default.join(dir, 'c3_learning.db');
    }
    return node_path_1.default.resolve(process.cwd(), 'c3_learning.db');
}
const dbPath = resolveDbPath();
console.log('[C3 DB] Database path:', dbPath);
exports.db = new node_sqlite_1.DatabaseSync(dbPath);
// Enable WAL mode and foreign keys for high performance and integrity
exports.db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
`);
function initDatabase() {
    exports.db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      current_streak INTEGER DEFAULT 0,
      longest_streak INTEGER DEFAULT 0,
      last_activity_date TEXT,
      xp INTEGER DEFAULT 0,
      level INTEGER DEFAULT 1,
      title TEXT DEFAULT 'Curious Beginner',
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_preferences (
      user_id TEXT PRIMARY KEY,
      preferred_difficulty TEXT DEFAULT 'intermediate',
      question_format TEXT DEFAULT 'mixed',
      teaching_depth TEXT DEFAULT 'conceptual_practical',
      learning_speed TEXT DEFAULT 'moderate',
      explanation_language TEXT DEFAULT 'English',
      practice_frequency TEXT DEFAULT 'balanced',
      daily_study_minutes INTEGER DEFAULT 30,
      natural_language_instruction TEXT DEFAULT '',
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      user_id TEXT PRIMARY KEY,
      gemini_api_key TEXT DEFAULT '',
      preferred_model TEXT DEFAULT 'gemini-2.5-flash',
      dark_mode INTEGER DEFAULT 0,
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS uploaded_materials (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      original_filename TEXT NOT NULL,
      file_type TEXT NOT NULL,
      file_size INTEGER NOT NULL,
      extracted_text TEXT NOT NULL,
      summary TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS roadmaps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      subject TEXT NOT NULL,
      description TEXT,
      source_material_id TEXT,
      deadline_date TEXT NOT NULL,
      daily_study_minutes INTEGER DEFAULT 30,
      status TEXT DEFAULT 'active', -- active, paused, completed
      current_pace_status TEXT DEFAULT 'on_track', -- on_track, behind, ahead, unrealistic
      pace_metadata_json TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (source_material_id) REFERENCES uploaded_materials(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS modules (
      id TEXT PRIMARY KEY,
      roadmap_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      order_index INTEGER NOT NULL,
      status TEXT DEFAULT 'available',
      FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS topics (
      id TEXT PRIMARY KEY,
      module_id TEXT NOT NULL,
      roadmap_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      order_index INTEGER NOT NULL,
      estimated_minutes INTEGER DEFAULT 20,
      difficulty TEXT DEFAULT 'medium',
      prerequisites_json TEXT DEFAULT '[]',
      learning_objectives_json TEXT DEFAULT '[]',
      mastery_status TEXT DEFAULT 'locked', -- locked, available, in_progress, needs_revision, mastered
      mastery_score REAL DEFAULT 0.0,
      total_attempts INTEGER DEFAULT 0,
      consecutive_successes INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (module_id) REFERENCES modules(id) ON DELETE CASCADE,
      FOREIGN KEY (roadmap_id) REFERENCES roadmaps(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS lessons (
      id TEXT PRIMARY KEY,
      topic_id TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      concept_summary TEXT NOT NULL,
      detailed_explanation TEXT NOT NULL,
      key_takeaways_json TEXT DEFAULT '[]',
      real_world_examples_json TEXT DEFAULT '[]',
      analogies_json TEXT DEFAULT '[]',
      common_misconceptions_json TEXT DEFAULT '[]',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quiz_questions (
      id TEXT PRIMARY KEY,
      topic_id TEXT NOT NULL,
      question_text TEXT NOT NULL,
      question_type TEXT NOT NULL, -- mcq, multi_select, true_false, fill_blank, numerical, short_descriptive
      options_json TEXT DEFAULT '[]',
      correct_answer_json TEXT NOT NULL,
      explanation TEXT NOT NULL,
      difficulty TEXT DEFAULT 'medium',
      targeted_concept TEXT,
      is_reinforcement INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      topic_id TEXT NOT NULL,
      question_id TEXT NOT NULL,
      user_answer_json TEXT NOT NULL,
      is_correct INTEGER NOT NULL,
      confidence_score REAL DEFAULT 1.0,
      misconception_identified TEXT,
      reinforcement_feedback TEXT,
      time_taken_seconds INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE,
      FOREIGN KEY (question_id) REFERENCES quiz_questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS topic_mastery_history (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      topic_id TEXT NOT NULL,
      mastery_score REAL NOT NULL,
      status TEXT NOT NULL,
      questions_answered INTEGER DEFAULT 0,
      questions_correct INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (topic_id) REFERENCES topics(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS xp_transactions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      amount INTEGER NOT NULL,
      source_type TEXT NOT NULL, -- lesson_complete, quiz_correct, topic_mastered, daily_goal, revision_complete
      reference_id TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS daily_streaks (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      activity_date TEXT NOT NULL, -- YYYY-MM-DD
      activities_count INTEGER DEFAULT 1,
      xp_earned INTEGER DEFAULT 0,
      minutes_spent INTEGER DEFAULT 0,
      UNIQUE(user_id, activity_date),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS achievements (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      badge_key TEXT NOT NULL,
      badge_name TEXT NOT NULL,
      badge_description TEXT NOT NULL,
      icon_name TEXT NOT NULL,
      unlocked_at TEXT DEFAULT (datetime('now')),
      UNIQUE(user_id, badge_key),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_topics_module ON topics(module_id);
    CREATE INDEX IF NOT EXISTS idx_topics_roadmap ON topics(roadmap_id);
    CREATE INDEX IF NOT EXISTS idx_quiz_questions_topic ON quiz_questions(topic_id);
    CREATE INDEX IF NOT EXISTS idx_quiz_attempts_user_topic ON quiz_attempts(user_id, topic_id);
    CREATE INDEX IF NOT EXISTS idx_daily_streaks_user ON daily_streaks(user_id, activity_date);
    CREATE INDEX IF NOT EXISTS idx_xp_user ON xp_transactions(user_id);
  `);
    console.log('Database initialized successfully with complete relational schema.');
}
