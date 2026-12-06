import React, { useState, useEffect } from 'react';
import { 
  Flame, 
  Zap, 
  Award, 
  BookOpen, 
  ArrowRight, 
  Clock, 
  Calendar, 
  CheckCircle2, 
  AlertTriangle, 
  Plus, 
  TrendingUp, 
  RefreshCw,
  Sparkles,
  Target
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { DashboardStats } from '../types';
import { cleanPunctuationAndSymbols } from '../components/FormattedText';

interface DashboardProps {
  onOpenNewRoadmap: () => void;
  onNavigateToRoadmap: (roadmapId: string) => void;
  onNavigateToTopic: (topicId: string) => void;
  onNavigateToUpload: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({
  onOpenNewRoadmap,
  onNavigateToRoadmap,
  onNavigateToTopic,
  onNavigateToUpload,
}) => {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await api.getDashboardAnalytics();
      setStats(data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-slate-500">Loading your learning dashboard...</p>
        </div>
      </div>
    );
  }

  const currentUser = stats?.user || user;
  const levelInfo = currentUser?.levelInfo;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      {/* Welcome & Streak Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-brand-600 via-brand-500 to-duo-green p-6 sm:p-8 text-white shadow-xl shadow-brand-500/15">
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-xs font-bold backdrop-blur-sm">
                Level {currentUser?.level}: {currentUser?.title}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Welcome back, {currentUser?.name || 'Learner'}! 👋
            </h1>
            <p className="mt-1 text-sm text-brand-100 max-w-xl">
              Ready to master new concepts today? Demonstrated understanding is your superpower.
            </p>
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            {stats?.nextTopicToLearn && (
              <button
                onClick={() => onNavigateToTopic(stats.nextTopicToLearn!.id)}
                className="px-5 py-3 rounded-2xl bg-white hover:bg-slate-100 text-brand-700 font-extrabold text-sm shadow-md transition-all active:scale-95 flex items-center gap-2"
              >
                <span>Continue Learning</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}

            <button
              onClick={onOpenNewRoadmap}
              className="px-4 py-3 rounded-2xl bg-brand-700/80 hover:bg-brand-800 text-white font-bold text-sm border border-brand-400/40 backdrop-blur-sm transition-all flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              <span className="hidden sm:inline">New Goal</span>
            </button>
          </div>
        </div>

        {/* Level XP Progress Bar */}
        {levelInfo && (
          <div className="mt-6 pt-5 border-t border-white/20">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5">
              <span>Level Progress</span>
              <span>
                {levelInfo.currentLevelXp} / {levelInfo.maxXp - levelInfo.minXp} XP ({levelInfo.progressPercent}%)
              </span>
            </div>
            <div className="w-full bg-black/20 rounded-full h-3 p-0.5 backdrop-blur-sm">
              <div 
                className="bg-amber-300 h-2 rounded-full transition-all duration-500 shadow-sm"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Top Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Streak */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center shrink-0">
            <Flame className="w-6 h-6 fill-amber-500" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {currentUser?.currentStreak || 0} <span className="text-sm font-semibold text-slate-500">days</span>
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Current Streak (Max: {currentUser?.longestStreak || 0})
            </div>
          </div>
        </div>

        {/* Mastered Topics */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.topicStats.mastered || 0} / {stats?.topicStats.total || 0}
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Mastered Concepts ({stats?.topicStats.completionPercent || 0}%)
            </div>
          </div>
        </div>

        {/* Quiz Accuracy */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.quizStats.accuracyPercent || 0}%
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Diagnostic Accuracy
            </div>
          </div>
        </div>

        {/* Total Study Time */}
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-2xl font-black text-slate-900 dark:text-white">
              {stats?.studyTime.totalHours || 0} <span className="text-sm font-semibold text-slate-500">hrs</span>
            </div>
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
              Time Dedicated ({stats?.studyTime.totalMinutes || 0} mins)
            </div>
          </div>
        </div>
      </div>

      {/* Recommended Next Action / In-Progress Concept */}
      {stats?.nextTopicToLearn && (
        <div className="p-6 rounded-3xl bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent border border-amber-200 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-md shadow-amber-500/20">
              <Sparkles className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-extrabold uppercase tracking-wide text-amber-600 dark:text-amber-400">
                Recommended Focus Topic Today
              </span>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                {cleanPunctuationAndSymbols(stats.nextTopicToLearn.title)}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                From <span className="font-semibold text-slate-700 dark:text-slate-300">{cleanPunctuationAndSymbols(stats.nextTopicToLearn.roadmap_title)}</span> • ~{stats.nextTopicToLearn.estimated_minutes} mins • {stats.nextTopicToLearn.difficulty}
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigateToTopic(stats.nextTopicToLearn!.id)}
            className="px-5 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs shadow-md shadow-brand-500/25 flex items-center justify-center gap-2 active:scale-95 transition-all self-start sm:self-auto"
          >
            <span>Start Practice</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Active Roadmaps Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-brand-500" />
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Active Learning Roadmaps
            </h2>
          </div>
          <button
            onClick={onOpenNewRoadmap}
            className="text-xs font-bold text-brand-600 dark:text-brand-400 hover:underline flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Create Roadmap</span>
          </button>
        </div>

        {stats?.activeRoadmaps && stats.activeRoadmaps.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {stats.activeRoadmaps.map((rm) => {
              const isAhead = rm.current_pace_status === 'ahead';
              const isBehind = rm.current_pace_status === 'behind';
              const isUnrealistic = rm.current_pace_status === 'unrealistic';

              return (
                <div
                  key={rm.id}
                  onClick={() => onNavigateToRoadmap(rm.id)}
                  className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-400 hover:shadow-lg transition-all cursor-pointer group flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        {cleanPunctuationAndSymbols(rm.subject)}
                      </span>

                      {/* Pace badge */}
                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider flex items-center gap-1 ${
                        isAhead
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : isBehind
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300'
                          : isUnrealistic
                          ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
                          : 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300'
                      }`}>
                        {rm.current_pace_status.replace('_', ' ')}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white group-hover:text-brand-500 transition-colors line-clamp-1">
                      {rm.title}
                    </h3>

                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-2">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        Deadline: {rm.deadline_date.split('T')[0]}
                      </span>
                      <span>•</span>
                      <span>{rm.daily_study_minutes} mins/day</span>
                    </div>
                  </div>

                  <div className="mt-6 pt-4 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                      <span className="text-slate-500">Progress</span>
                      <span className="text-slate-900 dark:text-white">
                        {rm.mastered_topics || 0}/{rm.total_topics || 0} ({rm.progressPercent}%)
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2">
                      <div 
                        className="bg-brand-500 h-2 rounded-full transition-all"
                        style={{ width: `${rm.progressPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-8 rounded-3xl bg-white dark:bg-slate-900 border border-dashed border-slate-300 dark:border-slate-700 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-950 text-brand-500 flex items-center justify-center mx-auto">
              <BookOpen className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                No active learning roadmaps yet
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                Create a customized curriculum for any subject or upload course materials to start mastering topics.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3">
              <button
                onClick={onOpenNewRoadmap}
                className="px-5 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs shadow-md shadow-brand-500/20"
              >
                Create First Roadmap
              </button>
              <button
                onClick={onNavigateToUpload}
                className="px-5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 text-slate-800 dark:text-slate-200 font-bold text-xs"
              >
                Upload Document
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Recent Badges / Achievements */}
      {stats?.achievements && stats.achievements.length > 0 && (
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-500" />
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              Unlocked Achievements
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {stats.achievements.map((ach) => (
              <div 
                key={ach.badge_key}
                className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center flex flex-col items-center justify-center gap-1.5 shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </div>
                <div className="font-extrabold text-xs text-slate-900 dark:text-white line-clamp-1">
                  {ach.badge_name}
                </div>
                <div className="text-[10px] text-slate-500 dark:text-slate-400 line-clamp-2 leading-tight">
                  {ach.badge_description}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
