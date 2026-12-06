export interface LevelInfo {
  level: number;
  title: string;
  minXp: number;
  maxXp: number;
  progressPercent: number;
  currentLevelXp: number;
  neededForNextLevel: number;
}

export const LEVELS = [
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

export interface User {
  id: string;
  email: string;
  name: string;
  currentStreak: number;
  longestStreak: number;
  xp: number;
  level: number;
  title: string;
  levelInfo?: LevelInfo;
}

export interface UserPreferences {
  preferred_difficulty: string;
  question_format: string;
  teaching_depth: string;
  learning_speed: string;
  explanation_language: string;
  practice_frequency: string;
  daily_study_minutes: number;
  natural_language_instruction?: string;
}

export interface UserSettings {
  preferred_model: string;
  dark_mode: number;
  has_custom_key: boolean;
}

export interface Achievement {
  badge_key: string;
  badge_name: string;
  badge_description: string;
  icon_name: string;
  unlocked_at: string;
}

export interface Topic {
  id: string;
  module_id: string;
  roadmap_id: string;
  title: string;
  description: string;
  order_index: number;
  estimated_minutes: number;
  difficulty: 'beginner' | 'medium' | 'hard';
  prerequisites: string[];
  learning_objectives: string[];
  mastery_status: 'locked' | 'available' | 'in_progress' | 'needs_revision' | 'mastered';
  mastery_score: number;
  total_attempts: number;
}

export interface Module {
  id: string;
  roadmap_id: string;
  title: string;
  description: string;
  order_index: number;
  status: string;
  topics: Topic[];
}

export interface PaceData {
  roadmapId: string;
  totalTopics: number;
  masteredTopics: number;
  inProgressTopics: number;
  remainingTopics: number;
  daysRemaining: number;
  dailyStudyMinutesAvailable: number;
  requiredDailyMinutes: number;
  targetTopicsPerDay: number;
  paceStatus: 'on_track' | 'ahead' | 'behind' | 'unrealistic';
  statusMessage: string;
  estimatedCompletionDate: string;
  recommendedTodayTarget: {
    topicsCount: number;
    estimatedMinutes: number;
    recommendedTopicIds: string[];
    priorityNotice?: string;
  };
  isUnrealistic: boolean;
  unrealisticWarning?: string;
}

export interface Roadmap {
  id: string;
  user_id: string;
  title: string;
  subject: string;
  description: string;
  deadline_date: string;
  daily_study_minutes: number;
  status: 'active' | 'paused' | 'completed';
  current_pace_status: 'on_track' | 'ahead' | 'behind' | 'unrealistic';
  total_topics: number;
  mastered_topics: number;
  in_progress_topics: number;
  needs_revision_topics: number;
  progressPercent: number;
  paceData?: PaceData;
  modules?: Module[];
}

export interface Lesson {
  id: string;
  title: string;
  concept_summary: string;
  detailed_explanation: string;
  key_takeaways: string[];
  real_world_examples: string[];
  analogies: string[];
  common_misconceptions: string[];
}

export interface Question {
  id: string;
  question_text: string;
  question_type: 'mcq' | 'multi_select' | 'true_false' | 'fill_blank' | 'numerical' | 'short_descriptive';
  options: string[];
  difficulty: string;
  targeted_concept: string;
  is_reinforcement?: boolean;
}

export interface EvaluationResult {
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
    targeted_questions: Question[];
  };
  xpEarned: number;
  nextAvailableTopicId?: string;
}

export interface DashboardStats {
  user: User;
  topicStats: {
    total: number;
    mastered: number;
    inProgress: number;
    needsRevision: number;
    available: number;
    locked: number;
    completionPercent: number;
  };
  quizStats: {
    totalAttempts: number;
    correctAnswers: number;
    accuracyPercent: number;
  };
  studyTime: {
    totalMinutes: number;
    totalHours: number;
  };
  activityHistory: {
    activity_date: string;
    activities_count: number;
    xp_earned: number;
    minutes_spent: number;
  }[];
  activeRoadmaps: Roadmap[];
  achievements: Achievement[];
  nextTopicToLearn?: {
    id: string;
    title: string;
    estimated_minutes: number;
    difficulty: string;
    mastery_status: string;
    roadmap_title: string;
    roadmap_id: string;
  };
}
