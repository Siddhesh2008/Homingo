import React, { useState, useEffect } from 'react';
import { 
  BarChart3, 
  Flame, 
  Clock, 
  CheckCircle2, 
  Target, 
  TrendingUp, 
  Award, 
  Calendar, 
  BookOpen, 
  AlertCircle 
} from 'lucide-react';
import { api } from '../services/api';
import { DashboardStats } from '../types';

export const ProgressAnalytics: React.FC = () => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        setLoading(true);
        const data = await api.getDashboardAnalytics();
        setStats(data);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-slate-500">Compiling your learning analytics...</p>
        </div>
      </div>
    );
  }

  const topicStats = stats?.topicStats;
  const quizStats = stats?.quizStats;
  const history = stats?.activityHistory || [];

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Progress & Learning Analytics
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Detailed cognitive breakdown of syllabus completion, mastery retention, and pacing.
        </p>
      </div>

      {/* Top Aggregates */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs font-bold text-slate-500">Syllabus Completion</span>
          <div className="text-2xl sm:text-3xl font-black text-brand-600 dark:text-brand-400">
            {topicStats?.completionPercent || 0}%
          </div>
          <div className="text-[11px] text-slate-400">
            {topicStats?.mastered || 0} of {topicStats?.total || 0} concepts mastered
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs font-bold text-slate-500">Diagnostic Accuracy</span>
          <div className="text-2xl sm:text-3xl font-black text-indigo-600 dark:text-indigo-400">
            {quizStats?.accuracyPercent || 0}%
          </div>
          <div className="text-[11px] text-slate-400">
            {quizStats?.correctAnswers || 0} correct of {quizStats?.totalAttempts || 0} questions
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs font-bold text-slate-500">Dedicated Study Time</span>
          <div className="text-2xl sm:text-3xl font-black text-blue-600 dark:text-blue-400">
            {stats?.studyTime.totalHours || 0} <span className="text-base font-normal">hrs</span>
          </div>
          <div className="text-[11px] text-slate-400">
            {stats?.studyTime.totalMinutes || 0} total minutes logged
          </div>
        </div>

        <div className="p-5 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-1">
          <span className="text-xs font-bold text-slate-500">Learning Streak</span>
          <div className="text-2xl sm:text-3xl font-black text-amber-500 flex items-center gap-1.5">
            <Flame className="w-6 h-6 fill-amber-500" />
            <span>{stats?.user.currentStreak || 0} d</span>
          </div>
          <div className="text-[11px] text-slate-400">
            All-time record: {stats?.user.longestStreak || 0} days
          </div>
        </div>
      </div>

      {/* Two Column Layout: Topic Breakdown & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Topic Mastery Distribution */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-5">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-brand-500" />
            Concept Mastery Distribution
          </h3>

          <div className="space-y-3">
            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  Mastered Concepts
                </span>
                <span className="text-slate-900 dark:text-white">
                  {topicStats?.mastered || 0} ({topicStats?.total ? Math.round((topicStats.mastered / topicStats.total) * 100) : 0}%)
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                <div 
                  className="bg-emerald-500 h-2.5 rounded-full transition-all"
                  style={{ width: `${topicStats?.total ? (topicStats.mastered / topicStats.total) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                  In Progress
                </span>
                <span className="text-slate-900 dark:text-white">
                  {topicStats?.inProgress || 0}
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                <div 
                  className="bg-blue-500 h-2.5 rounded-full transition-all"
                  style={{ width: `${topicStats?.total ? (topicStats.inProgress / topicStats.total) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                  Needs Revision / Reinforcement
                </span>
                <span className="text-slate-900 dark:text-white">
                  {topicStats?.needsRevision || 0}
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                <div 
                  className="bg-amber-500 h-2.5 rounded-full transition-all"
                  style={{ width: `${topicStats?.total ? (topicStats.needsRevision / topicStats.total) * 100 : 0}%` }}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs font-bold mb-1">
                <span className="flex items-center gap-1.5 text-slate-500 dark:text-slate-400">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                  Locked Prerequisites
                </span>
                <span className="text-slate-900 dark:text-white">
                  {topicStats?.locked || 0}
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-2.5">
                <div 
                  className="bg-slate-400 h-2.5 rounded-full transition-all"
                  style={{ width: `${topicStats?.total ? (topicStats.locked / topicStats.total) * 100 : 0}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* 14-Day Activity Log */}
        <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
          <h3 className="font-extrabold text-base text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            14-Day Learning Velocity
          </h3>

          {history.length > 0 ? (
            <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
              {history.map((day) => (
                <div
                  key={day.activity_date}
                  className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-slate-700 dark:text-slate-300">
                      {day.activity_date}
                    </span>
                    <span className="text-slate-400">
                      {day.activities_count} activities
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-slate-600 dark:text-slate-300">
                      {day.minutes_spent} mins
                    </span>
                    <span className="font-extrabold text-brand-600 dark:text-brand-400">
                      +{day.xp_earned} XP
                    </span>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-xs text-slate-500">
              No recent activity recorded yet. Complete a lesson to see your daily velocity!
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
