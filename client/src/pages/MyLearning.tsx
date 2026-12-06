import React, { useState, useEffect } from 'react';
import { 
  Map, 
  Plus, 
  Calendar, 
  Clock, 
  AlertTriangle, 
  CheckCircle2, 
  Lock, 
  PlayCircle, 
  RotateCcw, 
  Sliders, 
  Sparkles, 
  Trash2, 
  PauseCircle,
  TrendingUp,
  ChevronDown,
  ChevronRight,
  Send
} from 'lucide-react';
import { api } from '../services/api';
import { Roadmap, Module, Topic } from '../types';
import { useAuth } from '../context/AuthContext';
import { FormattedText, cleanPunctuationAndSymbols } from '../components/FormattedText';

interface MyLearningProps {
  onOpenNewRoadmap: () => void;
  onNavigateToTopic: (topicId: string) => void;
  selectedRoadmapId?: string | null;
}

export const MyLearning: React.FC<MyLearningProps> = ({
  onOpenNewRoadmap,
  onNavigateToTopic,
  selectedRoadmapId,
}) => {
  const { preferences, updatePreferencesState } = useAuth();
  const [roadmaps, setRoadmaps] = useState<Roadmap[]>([]);
  const [activeRoadmap, setActiveRoadmap] = useState<Roadmap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit Deadline / Schedule Modal
  const [isEditingSchedule, setIsEditingSchedule] = useState(false);
  const [editDeadline, setEditDeadline] = useState('');
  const [editMinutes, setEditMinutes] = useState(30);

  // Natural Language Preference Prompt
  const [naturalPrompt, setNaturalPrompt] = useState('');
  const [promptLoading, setPromptLoading] = useState(false);
  const [promptSuccess, setPromptSuccess] = useState('');

  // Accordion open modules state
  const [openModules, setOpenModules] = useState<Record<string, boolean>>({});

  const loadRoadmaps = async () => {
    try {
      setLoading(true);
      const list = await api.getRoadmaps();
      setRoadmaps(list);

      if (list.length > 0) {
        // If a specific roadmap is requested, select it; otherwise select the first active
        const toSelect = selectedRoadmapId 
          ? list.find(r => r.id === selectedRoadmapId) || list[0]
          : list[0];
        
        await selectRoadmapDetails(toSelect.id);
      } else {
        setActiveRoadmap(null);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load roadmaps');
    } finally {
      setLoading(false);
    }
  };

  const selectRoadmapDetails = async (id: string) => {
    try {
      const detailed = await api.getRoadmap(id);
      setActiveRoadmap(detailed);
      setEditDeadline(detailed.deadline_date.split('T')[0]);
      setEditMinutes(detailed.daily_study_minutes);

      // Default expand all modules
      if (detailed.modules) {
        const initialOpen: Record<string, boolean> = {};
        detailed.modules.forEach(m => { initialOpen[m.id] = true; });
        setOpenModules(initialOpen);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load roadmap details');
    }
  };

  useEffect(() => {
    loadRoadmaps();
  }, [selectedRoadmapId]);

  const toggleModule = (modId: string) => {
    setOpenModules(prev => ({ ...prev, [modId]: !prev[modId] }));
  };

  const handleUpdateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeRoadmap) return;
    try {
      const res = await api.updateRoadmap(activeRoadmap.id, {
        deadline_date: editDeadline,
        daily_study_minutes: editMinutes,
      });
      setIsEditingSchedule(false);
      await selectRoadmapDetails(activeRoadmap.id);
    } catch (err: any) {
      alert(err.message || 'Failed to update schedule');
    }
  };

  const handleToggleStatus = async () => {
    if (!activeRoadmap) return;
    const newStatus = activeRoadmap.status === 'active' ? 'paused' : 'active';
    try {
      await api.updateRoadmap(activeRoadmap.id, { status: newStatus });
      await selectRoadmapDetails(activeRoadmap.id);
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleDelete = async () => {
    if (!activeRoadmap) return;
    if (!confirm(`Are you sure you want to delete "${activeRoadmap.title}"?`)) return;
    try {
      await api.deleteRoadmap(activeRoadmap.id);
      await loadRoadmaps();
    } catch (err: any) {
      alert(err.message);
    }
  };

  const handleSendNaturalPrompt = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!naturalPrompt.trim()) return;

    setPromptLoading(true);
    setPromptSuccess('');
    try {
      const res = await api.updatePreferences({
        natural_language_instruction: naturalPrompt.trim()
      });
      updatePreferencesState(res.preferences);
      setPromptSuccess('AI Tutor preferences updated! Subsequent questions and lessons will adapt.');
      setNaturalPrompt('');
      setTimeout(() => setPromptSuccess(''), 4000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setPromptLoading(false);
    }
  };

  if (loading && roadmaps.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-slate-500">Loading your learning roadmaps...</p>
        </div>
      </div>
    );
  }

  if (roadmaps.length === 0) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-brand-50 dark:bg-brand-950 text-brand-500 flex items-center justify-center mx-auto shadow-sm">
          <Map className="w-8 h-8" />
        </div>
        <div>
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            No Roadmaps Yet
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Choose what you want to study or upload your syllabus to generate a personalized learning roadmap.
          </p>
        </div>
        <button
          onClick={onOpenNewRoadmap}
          className="px-6 py-3 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-sm shadow-md shadow-brand-500/25 inline-flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Create First Roadmap
        </button>
      </div>
    );
  }

  const pace = activeRoadmap?.paceData;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6 animate-fade-in">
      {/* Top Header & Roadmap Selector Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
            My Learning Roadmaps
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
            Structured syllabi adapting in real-time to your deadlines and mastery demonstration.
          </p>
        </div>

        <button
          onClick={onOpenNewRoadmap}
          className="px-4 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs shadow-md shadow-brand-500/25 flex items-center gap-2 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>New Roadmap</span>
        </button>
      </div>

      {/* Horizontal Roadmap Picker */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {roadmaps.map((r) => {
          const isSelected = activeRoadmap?.id === r.id;
          return (
            <button
              key={r.id}
              onClick={() => selectRoadmapDetails(r.id)}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold whitespace-nowrap transition-all border flex items-center gap-2 ${
                isSelected
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-900 border-slate-900 dark:border-white shadow-md'
                  : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-800 hover:border-brand-400'
              }`}
            >
              <span>{r.title}</span>
              <span className={`px-1.5 py-0.5 rounded-md text-[10px] ${
                isSelected ? 'bg-white/20 text-white dark:bg-black/20 dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
              }`}>
                {r.progressPercent}%
              </span>
            </button>
          );
        })}
      </div>

      {activeRoadmap && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* LEFT 2 COLUMNS: Visual Modules & Topics Roadmap */}
          <div className="lg:col-span-2 space-y-6">
            {/* Roadmap Overview Card */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span className="text-xs font-extrabold px-2.5 py-1 rounded-full bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-300 uppercase tracking-wider">
                    {activeRoadmap.subject}
                  </span>
                  <h2 className="text-xl font-extrabold text-slate-900 dark:text-white mt-2">
                    {activeRoadmap.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    onClick={() => setIsEditingSchedule(true)}
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title="Change Deadline / Daily Time"
                  >
                    <Sliders className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleToggleStatus}
                    className="p-2 rounded-xl text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                    title={activeRoadmap.status === 'active' ? "Pause Roadmap" : "Resume Roadmap"}
                  >
                    <PauseCircle className="w-4 h-4" />
                  </button>
                  <button
                    onClick={handleDelete}
                    className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                    title="Delete Roadmap"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {activeRoadmap.description || 'Structured step-by-step master roadmap designed to build solid conceptual intuition.'}
              </p>

              {/* Progress Bar */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                  <span className="text-slate-500">Overall Mastery Progress</span>
                  <span className="text-slate-900 dark:text-white">
                    {activeRoadmap.mastered_topics || 0} / {activeRoadmap.total_topics || 0} topics ({activeRoadmap.progressPercent}%)
                  </span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-slate-800 rounded-full h-3 p-0.5">
                  <div 
                    className="bg-brand-500 h-2 rounded-full transition-all duration-500 shadow-sm"
                    style={{ width: `${activeRoadmap.progressPercent}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Modules & Topics Accordion */}
            <div className="space-y-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <Map className="w-4 h-4 text-brand-500" />
                Curriculum Modules & Lessons
              </h3>

              {activeRoadmap.modules && activeRoadmap.modules.map((mod, mIndex) => {
                const isOpen = openModules[mod.id] ?? true;
                const masteredInMod = mod.topics.filter(t => t.mastery_status === 'mastered').length;

                return (
                  <div 
                    key={mod.id}
                    className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm"
                  >
                    {/* Module Accordion Header */}
                    <div 
                      onClick={() => toggleModule(mod.id)}
                      className="p-5 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-7 h-7 rounded-xl bg-brand-100 dark:bg-brand-900/60 text-brand-700 dark:text-brand-300 font-extrabold text-xs flex items-center justify-center">
                          {mIndex + 1}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
                            {cleanPunctuationAndSymbols(mod.title)}
                          </h4>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            {mod.topics.length} topics • {masteredInMod}/{mod.topics.length} Mastered
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <span className="text-xs font-bold text-slate-400">
                          {Math.round((masteredInMod / (mod.topics.length || 1)) * 100)}%
                        </span>
                        {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                      </div>
                    </div>

                    {/* Topics List */}
                    {isOpen && (
                      <div className="p-4 pt-0 space-y-2.5 border-t border-slate-100 dark:border-slate-800">
                        {mod.topics.map((t) => {
                          const isLocked = t.mastery_status === 'locked';
                          const isMastered = t.mastery_status === 'mastered';
                          const isRevision = t.mastery_status === 'needs_revision';
                          const isInProgress = t.mastery_status === 'in_progress';
                          const isAvailable = t.mastery_status === 'available';

                          return (
                            <div
                              key={t.id}
                              className={`p-4 rounded-2xl border transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                isMastered
                                  ? 'bg-emerald-50/40 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                                  : isRevision
                                  ? 'bg-amber-50/50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-800'
                                  : isInProgress
                                  ? 'bg-blue-50/40 dark:bg-blue-950/20 border-blue-200 dark:border-blue-800'
                                  : isLocked
                                  ? 'bg-slate-50 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800 opacity-60'
                                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-brand-300'
                              }`}
                            >
                              <div className="flex items-start gap-3">
                                <div className="mt-0.5">
                                  {isMastered && <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />}
                                  {isRevision && <RotateCcw className="w-5 h-5 text-amber-500 animate-spin-slow" />}
                                  {isInProgress && <PlayCircle className="w-5 h-5 text-blue-500" />}
                                  {isAvailable && <PlayCircle className="w-5 h-5 text-brand-500" />}
                                  {isLocked && <Lock className="w-5 h-5 text-slate-400" />}
                                </div>

                                <div>
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <h5 className="font-extrabold text-sm text-slate-900 dark:text-white">
                                      {cleanPunctuationAndSymbols(t.title)}
                                    </h5>
                                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${
                                      isMastered
                                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                                        : isRevision
                                        ? 'bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-200'
                                        : isLocked
                                        ? 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                                        : 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200'
                                    }`}>
                                      {t.mastery_status.replace('_', ' ')}
                                    </span>
                                  </div>

                                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-1">
                                    {cleanPunctuationAndSymbols(t.description)}
                                  </p>

                                  <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-1.5">
                                    <span>~{t.estimated_minutes} mins</span>
                                    <span>•</span>
                                    <span className="capitalize">{t.difficulty}</span>
                                    {t.mastery_score > 0 && (
                                      <>
                                        <span>•</span>
                                        <span className="font-bold text-slate-600 dark:text-slate-300">
                                          Score: {t.mastery_score}%
                                        </span>
                                      </>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <button
                                disabled={isLocked}
                                onClick={() => onNavigateToTopic(t.id)}
                                className={`px-4 py-2 rounded-xl font-extrabold text-xs transition-all flex items-center justify-center gap-1.5 self-start sm:self-auto ${
                                  isMastered
                                    ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200'
                                    : isRevision
                                    ? 'bg-amber-500 hover:bg-amber-600 text-white shadow-md shadow-amber-500/20'
                                    : isLocked
                                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                                    : 'bg-brand-500 hover:bg-brand-600 text-white shadow-md shadow-brand-500/20 active:scale-95'
                                }`}
                              >
                                {isMastered ? 'Review Concept' : isRevision ? 'Strengthen Weakness' : 'Start Lesson'}
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT COLUMN: Adaptive Pace Engine & Natural Language Preferences */}
          <div className="space-y-6">
            {/* Adaptive Pace Engine Card */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-brand-600 dark:text-brand-400">
                <TrendingUp className="w-5 h-5" />
                <h3 className="font-extrabold text-sm uppercase tracking-wide">
                  Adaptive Learning Pace Engine
                </h3>
              </div>

              {pace?.isUnrealistic && (
                <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-300 text-xs font-semibold flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500 mt-0.5" />
                  <span>{pace.unrealisticWarning}</span>
                </div>
              )}

              <div className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500">Pace Status</span>
                  <span className="font-extrabold capitalize px-2 py-0.5 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs">
                    {pace?.paceStatus.replace('_', ' ') || 'On Track'}
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500">Days Remaining</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {pace?.daysRemaining || 14} days
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500">Daily Study Allocation</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {pace?.dailyStudyMinutesAvailable || 30} mins/day
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500">Required Daily Pace</span>
                  <span className="font-bold text-brand-600 dark:text-brand-400">
                    ~{pace?.requiredDailyMinutes || 25} mins/day
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500">Target Topics/Day</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {pace?.targetTopicsPerDay || 1} topic(s)
                  </span>
                </div>

                <div className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                  <span className="text-slate-500">Est. Completion</span>
                  <span className="font-bold text-slate-900 dark:text-white">
                    {pace?.estimatedCompletionDate || activeRoadmap.deadline_date.split('T')[0]}
                  </span>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed italic bg-brand-50/50 dark:bg-brand-950/20 p-3 rounded-2xl border border-brand-100 dark:border-brand-900/30">
                "{pace?.statusMessage || 'Keep steady! You are on pace to master this roadmap before your deadline.'}"
              </p>

              <button
                onClick={() => setIsEditingSchedule(true)}
                className="w-full py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 font-bold text-xs transition-colors flex items-center justify-center gap-2"
              >
                <Sliders className="w-3.5 h-3.5" />
                <span>Adjust Deadline & Time</span>
              </button>
            </div>

            {/* Natural Language Adaptive Instructions */}
            <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                <Sparkles className="w-5 h-5" />
                <h3 className="font-extrabold text-sm uppercase tracking-wide">
                  Natural Language Tuning
                </h3>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Instruct your AI Tutor in plain words. It immediately re-calibrates difficulty, question types, and explanation styles.
              </p>

              {promptSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-900 text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                  {promptSuccess}
                </div>
              )}

              {/* Quick Prompt Pills */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Make questions harder',
                  'Teach using only MCQs',
                  'Explain from basics',
                  'Focus on numerical problems',
                  'Use simple English'
                ].map((qp) => (
                  <button
                    key={qp}
                    type="button"
                    onClick={() => setNaturalPrompt(qp)}
                    className="px-2.5 py-1 rounded-xl text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-brand-50 hover:text-brand-600 transition-colors"
                  >
                    + {qp}
                  </button>
                ))}
              </div>

              <form onSubmit={handleSendNaturalPrompt} className="space-y-2">
                <div className="relative">
                  <textarea
                    rows={2}
                    value={naturalPrompt}
                    onChange={(e) => setNaturalPrompt(e.target.value)}
                    placeholder="e.g. 'Give me challenging real-world application questions'"
                    className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-500 resize-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={promptLoading || !naturalPrompt.trim()}
                  className="w-full py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-indigo-600/20 transition-all flex items-center justify-center gap-1.5"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{promptLoading ? 'Adapting...' : 'Apply Learning Instruction'}</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Edit Deadline Modal */}
      {isEditingSchedule && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              Adjust Learning Schedule
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Change your deadline or available daily study time. The Adaptive Pace Engine will recalculate your target velocity automatically.
            </p>

            <form onSubmit={handleUpdateSchedule} className="space-y-4 pt-2">
              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-brand-500" />
                  Target Deadline
                </label>
                <input
                  type="date"
                  required
                  value={editDeadline}
                  onChange={(e) => setEditDeadline(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-brand-500" />
                  Daily Study Time
                </label>
                <select
                  value={editMinutes}
                  onChange={(e) => setEditMinutes(Number(e.target.value))}
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm"
                >
                  <option value={15}>15 minutes (Casual)</option>
                  <option value={30}>30 minutes (Balanced)</option>
                  <option value={45}>45 minutes (Focused)</option>
                  <option value={60}>60 minutes (Intensive)</option>
                  <option value={90}>90 minutes (Sprint)</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditingSchedule(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 font-bold text-xs"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs shadow-md shadow-brand-500/20"
                >
                  Save Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
