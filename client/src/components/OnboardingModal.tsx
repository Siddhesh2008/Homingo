import React, { useState } from 'react';
import { 
  X, 
  Sparkles, 
  ArrowRight, 
  ArrowLeft, 
  Clock, 
  Calendar, 
  GraduationCap, 
  BookOpen, 
  Sliders, 
  Languages, 
  Check 
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';

interface OnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (roadmapId: string) => void;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const { refreshUserData } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form State
  const [subject, setSubject] = useState('');
  const [knowledgeLevel, setKnowledgeLevel] = useState('beginner'); // beginner, intermediate, advanced
  const [learningObjective, setLearningObjective] = useState('mastery'); // exam, job, curiosity, mastery
  const [deadline, setDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14); // 2 weeks default
    return d.toISOString().split('T')[0];
  });
  const [dailyMinutes, setDailyMinutes] = useState(30);
  const [questionFormat, setQuestionFormat] = useState('mixed');
  const [language, setLanguage] = useState('English');
  const [customPrompt, setCustomPrompt] = useState('');

  if (!isOpen) return null;

  const popularSubjects = [
    'Linear Algebra',
    'Python for Machine Learning',
    'Microeconomics',
    'Cellular & Molecular Biology',
    'Data Structures & Algorithms',
    'Calculus I'
  ];

  const handleFinish = async () => {
    if (!subject.trim()) {
      setError('Please specify what you want to learn');
      setStep(1);
      return;
    }

    setError('');
    setLoading(true);

    try {
      // 1. Update user preferences first
      await api.updatePreferences({
        preferred_difficulty: knowledgeLevel,
        question_format: questionFormat,
        teaching_depth: learningObjective === 'exam' ? 'exam_oriented' : 'conceptual_practical',
        learning_speed: dailyMinutes >= 45 ? 'fast_track' : 'moderate',
        explanation_language: language,
        daily_study_minutes: dailyMinutes,
        natural_language_instruction: customPrompt
      });

      // 2. Generate roadmap
      const res = await api.createRoadmap({
        subject: subject.trim(),
        deadline_date: deadline,
        daily_study_minutes: dailyMinutes,
      });

      await refreshUserData();
      onSuccess(res.roadmapId);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to generate personalized curriculum');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-sm animate-fade-in">
      <div 
        className="w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Progress bar */}
        <div className="w-full bg-slate-100 dark:bg-slate-800 h-1.5">
          <div 
            className="bg-brand-500 h-1.5 transition-all duration-300"
            style={{ width: `${(step / 3) * 100}%` }}
          />
        </div>

        {/* Modal Header */}
        <div className="px-6 py-4 flex items-center justify-between border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-full bg-brand-100 dark:bg-brand-900/60 text-brand-600 dark:text-brand-400 font-extrabold text-xs flex items-center justify-center">
              {step}/3
            </span>
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              {step === 1 ? 'Target Subject' : step === 2 ? 'Goals & Timeline' : 'Preferences & Style'}
            </span>
          </div>
          <button 
            onClick={onClose}
            className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="p-6">
          {/* STEP 1: SUBJECT & KNOWLEDGE LEVEL */}
          {step === 1 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mb-1">
                  What subject do you want to master?
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  C3 generates a personalized syllabus structured from fundamentals to advanced concepts.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Subject or Topic Title
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="e.g. Linear Algebra, Cellular Biology, Macroeconomics"
                  className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>

              <div>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block mb-2">
                  Or pick a popular topic:
                </span>
                <div className="flex flex-wrap gap-2">
                  {popularSubjects.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSubject(s)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                        subject === s
                          ? 'bg-brand-500 text-white border-brand-500'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:border-brand-300'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  Your Current Knowledge Level
                </label>
                <div className="grid grid-cols-3 gap-2.5">
                  {[
                    { key: 'beginner', label: 'Beginner', desc: 'Starting from scratch' },
                    { key: 'intermediate', label: 'Intermediate', desc: 'Know the basics' },
                    { key: 'advanced', label: 'Advanced', desc: 'Looking for depth' },
                  ].map((lvl) => (
                    <button
                      key={lvl.key}
                      type="button"
                      onClick={() => setKnowledgeLevel(lvl.key)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        knowledgeLevel === lvl.key
                          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/40 text-brand-900 dark:text-brand-200 ring-2 ring-brand-500'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-bold text-xs">{lvl.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{lvl.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: GOALS & DEADLINE (PACE ENGINE) */}
          {step === 2 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mb-1">
                  When is your deadline?
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Our Adaptive Pace Engine will calculate a realistic daily schedule so you never fall behind.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                    <Calendar className="w-4 h-4 text-brand-500" />
                    Target Completion Date
                  </label>
                  <input
                    type="date"
                    required
                    value={deadline}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setDeadline(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                    <Clock className="w-4 h-4 text-brand-500" />
                    Available Study Time / Day
                  </label>
                  <select
                    value={dailyMinutes}
                    onChange={(e) => setDailyMinutes(Number(e.target.value))}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value={15}>15 minutes (Casual)</option>
                    <option value={30}>30 minutes (Recommended)</option>
                    <option value={45}>45 minutes (Focused)</option>
                    <option value={60}>60 minutes (Intensive)</option>
                    <option value={90}>90 minutes (Sprint)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                  What is your primary learning goal?
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { key: 'mastery', label: 'True Mastery', desc: 'Understand deeply from first principles' },
                    { key: 'exam', label: 'Exam / Test Prep', desc: 'Focus on high-yield exam patterns' },
                    { key: 'job', label: 'Career / Practical', desc: 'Real-world projects & practical skills' },
                    { key: 'curiosity', label: 'Curiosity & Hobby', desc: 'Fun analogies and broad concepts' },
                  ].map((goal) => (
                    <button
                      key={goal.key}
                      type="button"
                      onClick={() => setLearningObjective(goal.key)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        learningObjective === goal.key
                          ? 'border-brand-500 bg-brand-50/60 dark:bg-brand-950/40 text-brand-900 dark:text-brand-200 ring-2 ring-brand-500'
                          : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-bold text-xs">{goal.label}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{goal.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: PREFERENCES & NATURAL LANGUAGE PROMPTS */}
          {step === 3 && (
            <div className="space-y-5 animate-fade-in">
              <div>
                <h3 className="text-xl font-extrabold text-slate-900 dark:text-white mb-1">
                  Tailor your learning experience
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Select question types or give custom instructions in plain English.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
                    Preferred Question Format
                  </label>
                  <select
                    value={questionFormat}
                    onChange={(e) => setQuestionFormat(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="mixed">Mixed (MCQs, Multi-select, Numerical)</option>
                    <option value="mcq">Primarily Multiple Choice (MCQs)</option>
                    <option value="numerical">Focus on Numerical / Calculations</option>
                    <option value="short_descriptive">Conceptual & Short Explanations</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-1.5">
                    <Languages className="w-4 h-4 text-brand-500" />
                    Explanation Language
                  </label>
                  <input
                    type="text"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    placeholder="English, Simple English, Hindi, Spanish"
                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-brand-500" />
                  Custom Instruction (Natural Language)
                </label>
                <textarea
                  rows={2}
                  value={customPrompt}
                  onChange={(e) => setCustomPrompt(e.target.value)}
                  placeholder="e.g. 'Use simple real-world examples', 'Focus heavily on problem solving', 'Explain everything from first principles'"
                  className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-brand-500"
                />
              </div>
            </div>
          )}

          {/* Navigation Controls */}
          <div className="mt-8 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:text-slate-900 font-bold text-xs flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
            ) : <div />}

            {step < 3 ? (
              <button
                type="button"
                onClick={() => {
                  if (step === 1 && !subject.trim()) {
                    setError('Please enter a subject name');
                    return;
                  }
                  setError('');
                  setStep(step + 1);
                }}
                className="px-5 py-2.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-xs shadow-md shadow-brand-500/25 flex items-center gap-2 active:scale-95"
              >
                Continue
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={loading}
                onClick={handleFinish}
                className="px-6 py-2.5 rounded-2xl bg-gradient-to-r from-brand-600 to-duo-green hover:opacity-95 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-brand-500/30 flex items-center gap-2 active:scale-95"
              >
                {loading ? (
                  <>
                    <Sparkles className="w-4 h-4 animate-spin" />
                    Generating AI Roadmap...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Generate My Roadmap
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
