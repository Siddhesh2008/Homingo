import React, { useState, useEffect } from 'react';
import { 
  User as UserIcon, 
  Settings, 
  Sparkles, 
  ShieldCheck, 
  Flame, 
  Zap, 
  Key, 
  Sliders, 
  Languages, 
  Check, 
  Save,
  Cpu,
  LogOut,
  Moon
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import { LEVELS } from '../types';
import { DarkModeToggle } from '../components/DarkModeToggle';

export const ProfileSettings: React.FC = () => {
  const { user, preferences, settings, refreshUserData, updatePreferencesState, logout } = useAuth();

  // Preferences State
  const [difficulty, setDifficulty] = useState(preferences?.preferred_difficulty || 'intermediate');
  const [questionFormat, setQuestionFormat] = useState(preferences?.question_format || 'mixed');
  const [teachingDepth, setTeachingDepth] = useState(preferences?.teaching_depth || 'conceptual_practical');
  const [learningSpeed, setLearningSpeed] = useState(preferences?.learning_speed || 'moderate');
  const [language, setLanguage] = useState(preferences?.explanation_language || 'English');
  const [dailyMinutes, setDailyMinutes] = useState(preferences?.daily_study_minutes || 30);
  const [customPrompt, setCustomPrompt] = useState(preferences?.natural_language_instruction || '');

  // Settings State
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(settings?.preferred_model || 'gemini-2.5-flash');

  const [prefSaving, setPrefSaving] = useState(false);
  const [prefMessage, setPrefMessage] = useState('');

  const [settingsSaving, setSettingsSaving] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');

  useEffect(() => {
    if (preferences) {
      setDifficulty(preferences.preferred_difficulty || 'intermediate');
      setQuestionFormat(preferences.question_format || 'mixed');
      setTeachingDepth(preferences.teaching_depth || 'conceptual_practical');
      setLearningSpeed(preferences.learning_speed || 'moderate');
      setLanguage(preferences.explanation_language || 'English');
      setDailyMinutes(preferences.daily_study_minutes || 30);
      setCustomPrompt(preferences.natural_language_instruction || '');
    }
    if (settings) {
      setModel(settings.preferred_model || 'gemini-2.5-flash');
    }
  }, [preferences, settings]);

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefSaving(true);
    setPrefMessage('');
    try {
      const res = await api.updatePreferences({
        preferred_difficulty: difficulty,
        question_format: questionFormat,
        teaching_depth: teachingDepth,
        learning_speed: learningSpeed,
        explanation_language: language,
        daily_study_minutes: dailyMinutes,
        natural_language_instruction: customPrompt
      });
      updatePreferencesState(res.preferences);
      setPrefMessage('Preferences saved successfully!');
      setTimeout(() => setPrefMessage(''), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to save preferences');
    } finally {
      setPrefSaving(false);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSettingsSaving(true);
    setSettingsMessage('');
    try {
      const res = await api.updateSettings({
        gemini_api_key: apiKey ? apiKey.trim() : undefined,
        preferred_model: model,
      });
      setApiKey('');
      setSettingsMessage('AI engine configuration updated!');
      await refreshUserData();
      setTimeout(() => setSettingsMessage(''), 4000);
    } catch (err: any) {
      alert(err.message || 'Failed to update settings');
    } finally {
      setSettingsSaving(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-8 animate-fade-in">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
          Profile & Adaptive Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
          Customize how C3 teaches, configure your AI engine, and manage your learner profile.
        </p>
      </div>

      {/* Profile Overview Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-3xl bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center font-black text-2xl">
            {user?.name.charAt(0).toUpperCase() || 'L'}
          </div>
          <div>
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              {user?.name}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {user?.email}
            </p>
            <div className="flex items-center gap-2 mt-2">
              <span className="px-2.5 py-0.5 rounded-full bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-300 font-extrabold text-xs">
                Level {user?.level}: {user?.title}
              </span>
              <span className="text-xs font-bold text-slate-400">
                • {user?.xp} Total XP
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 self-start sm:self-auto">
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-center">
            <div className="flex items-center justify-center gap-1 text-amber-500 font-black text-lg">
              <Flame className="w-5 h-5 fill-amber-500" />
              <span>{user?.currentStreak || 0}</span>
            </div>
            <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">
              Current Streak
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-center">
            <div className="flex items-center justify-center gap-1 text-indigo-600 font-black text-lg">
              <Zap className="w-5 h-5 fill-indigo-600" />
              <span>{user?.longestStreak || 0}</span>
            </div>
            <div className="text-[10px] font-bold text-slate-500 uppercase mt-0.5">
              Longest Streak
            </div>
          </div>
        </div>
      </div>

      {/* Appearance & Session Quick Controls */}
      <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-700 dark:text-slate-300">
            <Moon className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-extrabold text-sm text-slate-900 dark:text-white">
              Application Theme
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Toggle between modern Light and high-contrast Dark workspace.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-stretch sm:self-auto justify-end">
          <DarkModeToggle showLabel className="shadow-xs" />
          <button
            type="button"
            onClick={logout}
            className="px-4 py-2 rounded-full border border-rose-200 dark:border-rose-900/60 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition-all flex items-center gap-1.5"
            title="Log out of this account"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* Adaptive Learning Preferences */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5 text-brand-500" />
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              Adaptive Learning Preferences
            </h3>
          </div>
          {prefMessage && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Check className="w-4 h-4" />
              {prefMessage}
            </span>
          )}
        </div>

        <form onSubmit={handleSavePreferences} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Preferred Difficulty
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="beginner">Beginner (Foundations first)</option>
                <option value="intermediate">Intermediate (Standard)</option>
                <option value="advanced">Advanced (Deep theoretical rigor)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Preferred Question Format
              </label>
              <select
                value={questionFormat}
                onChange={(e) => setQuestionFormat(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="mixed">Mixed (MCQs, Multi-select, Numericals)</option>
                <option value="mcq">Multiple Choice Only (MCQs)</option>
                <option value="numerical">Focus on Numerical Calculations</option>
                <option value="short_descriptive">Short Descriptive Answers</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Teaching Depth
              </label>
              <select
                value={teachingDepth}
                onChange={(e) => setTeachingDepth(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="quick_overview">Quick Overview (High speed)</option>
                <option value="conceptual_practical">Conceptual & Practical (Recommended)</option>
                <option value="deep_dive_rigorous">Deep Dive & Rigorous</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Languages className="w-3.5 h-3.5 text-brand-500" />
                Explanation Language
              </label>
              <input
                type="text"
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                placeholder="English, Simple English, Spanish"
                className="w-full px-4 py-2 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Daily Study Goal
              </label>
              <select
                value={dailyMinutes}
                onChange={(e) => setDailyMinutes(Number(e.target.value))}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
              >
                <option value={15}>15 minutes / day</option>
                <option value={30}>30 minutes / day</option>
                <option value={45}>45 minutes / day</option>
                <option value={60}>60 minutes / day</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Learning Speed
              </label>
              <select
                value={learningSpeed}
                onChange={(e) => setLearningSpeed(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
              >
                <option value="moderate">Moderate (Balanced)</option>
                <option value="fast_track">Fast Track (Accelerated)</option>
                <option value="deliberate_mastery">Deliberate Mastery (Deep repetition)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
              Custom AI Persona & Prompt Instruction
            </label>
            <textarea
              rows={2}
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              placeholder="e.g. 'Use simple metaphors, focus heavily on numerical problems, make questions tough'"
              className="w-full p-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs"
            />
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={prefSaving}
              className="px-6 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs shadow-md shadow-brand-500/20 flex items-center gap-2 active:scale-95 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{prefSaving ? 'Saving...' : 'Save Preferences'}</span>
            </button>
          </div>
        </form>
      </div>

      {/* AI Engine & Gemini Configuration Card */}
      <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Cpu className="w-5 h-5 text-indigo-500" />
            <h3 className="font-extrabold text-base text-slate-900 dark:text-white">
              Google Gemini Engine Configuration
            </h3>
          </div>
          {settingsMessage && (
            <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
              <Check className="w-4 h-4" />
              {settingsMessage}
            </span>
          )}
        </div>

        <form onSubmit={handleSaveSettings} className="space-y-4">
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <span className="font-bold text-slate-800 dark:text-slate-200">Security Notice: </span>
            Your API key is never exposed to frontend client code. It is securely saved in backend server configuration and used exclusively for your account's roadmap generation and answer evaluation.
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-indigo-500" />
                Custom Gemini API Key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder={settings?.has_custom_key ? "•••••••••••••••• (Key Configured)" : "AIzaSy..."}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-mono"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                Leave empty to keep existing key or use system environment default.
              </span>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                Active Gemini Model
              </label>
              <select
                value={model}
                onChange={(e) => setModel(e.target.value)}
                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs font-semibold"
              >
                <option value="gemini-2.5-flash">Gemini 2.5 Flash (Fast, Recommended)</option>
                <option value="gemini-1.5-flash">Gemini 1.5 Flash</option>
                <option value="gemini-2.0-flash">Gemini 2.0 Flash</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={settingsSaving}
              className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md shadow-indigo-600/20 flex items-center gap-2 active:scale-95 transition-all"
            >
              <Save className="w-4 h-4" />
              <span>{settingsSaving ? 'Saving...' : 'Save AI Settings'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
