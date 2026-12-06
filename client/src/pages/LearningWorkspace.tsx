import React, { useState, useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  ArrowLeft, 
  ArrowRight, 
  BookOpen, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  RotateCcw, 
  Award, 
  HelpCircle, 
  Lightbulb, 
  Layers, 
  Check, 
  AlertTriangle,
  Brain,
  ShieldCheck,
  Compass
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Lesson, Question, EvaluationResult } from '../types';
import { FormattedText } from '../components/FormattedText';
import { EducationalIllustration } from '../components/EducationalIllustration';
import { DoubtSolverBox } from '../components/DoubtSolverBox';
import { CelebrationOverlay } from '../components/CelebrationOverlay';
import { sounds } from '../services/soundEffects';

interface LearningWorkspaceProps {
  topicId: string;
  onBackToRoadmap: () => void;
  onNextTopic: (nextId: string) => void;
}

export const LearningWorkspace: React.FC<LearningWorkspaceProps> = ({
  topicId,
  onBackToRoadmap,
  onNextTopic,
}) => {
  const { user, refreshUserData } = useAuth();

  const [loading, setLoading] = useState(true);
  const [topic, setTopic] = useState<any>(null);
  const [lesson, setLesson] = useState<Lesson | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [pastAttempts, setPastAttempts] = useState<any[]>([]);

  // Workspace Mode: 'teach' (reading concept) | 'practice' (answering questions) | 'result' (feedback & mastery)
  const [mode, setMode] = useState<'teach' | 'practice' | 'result'>('teach');

  // Interactive Quiz Answers State: questionId -> answer
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [evaluating, setEvaluating] = useState(false);
  const [evaluationResult, setEvaluationResult] = useState<EvaluationResult | null>(null);
  const [error, setError] = useState('');

  // Configurable mastery threshold (default 80%)
  const [customThreshold, setCustomThreshold] = useState(80);

  // Satisfying XP Gain & Level Up Notification Overlay
  const [xpGain, setXpGain] = useState<{ amount: number; message: string; id: number } | null>(null);
  const [levelUpInfo, setLevelUpInfo] = useState<{ level: number; title: string } | null>(null);

  const handleEarnXp = (amount: number, message: string) => {
    if (amount <= 0) return;
    setXpGain({ amount, message, id: Date.now() });
  };

  const handleProceedToPractice = async () => {
    try {
      const res = await api.completeLesson(topicId);
      if (res.xpEarned > 0) {
        handleEarnXp(res.xpEarned, 'Lesson Concept Studied');
        if (user && res.levelInfo && res.levelInfo.level > user.level) {
          setLevelUpInfo({ level: res.levelInfo.level, title: res.levelInfo.title });
        }
      }
      await refreshUserData();
    } catch (_) {}
    setMode('practice');
  };

  const loadTopicData = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await api.getTopicLessonAndQuestions(topicId);
      setTopic(data.topic);
      setLesson(data.lesson);
      setQuestions(data.questions);
      setPastAttempts(data.pastAttempts || []);

      // If already mastered or in revision, user can still review lesson first
      setMode('teach');
      setAnswers({});
      setEvaluationResult(null);
    } catch (err: any) {
      setError(err.message || 'Failed to load lesson workspace');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTopicData();
  }, [topicId]);

  const handleSelectOption = (qId: string, optIndex: number) => {
    setAnswers(prev => ({ ...prev, [qId]: optIndex }));
  };

  const handleToggleMultiSelect = (qId: string, optIndex: number) => {
    const current: number[] = Array.isArray(answers[qId]) ? answers[qId] : [];
    if (current.includes(optIndex)) {
      setAnswers(prev => ({ ...prev, [qId]: current.filter(x => x !== optIndex) }));
    } else {
      setAnswers(prev => ({ ...prev, [qId]: [...current, optIndex] }));
    }
  };

  const handleTextAnswer = (qId: string, text: string) => {
    setAnswers(prev => ({ ...prev, [qId]: text }));
  };

  const handleSubmitQuiz = async () => {
    // Validate that user answered all questions
    const unanswered = questions.filter(q => answers[q.id] === undefined || answers[q.id] === '');
    if (unanswered.length > 0) {
      if (!confirm(`You have ${unanswered.length} unanswered questions. Submit anyway for evaluation?`)) {
        return;
      }
    }

    setEvaluating(true);
    setError('');

    const formattedAnswers = questions.map(q => ({
      questionId: q.id,
      userAnswer: answers[q.id] !== undefined ? answers[q.id] : ''
    }));

    try {
      const oldLevel = user?.level || 1;
      const result = await api.evaluateSubmission(topicId, formattedAnswers, customThreshold);
      setEvaluationResult(result);
      setMode('result');

      // Trigger celebration confetti & satisfying audio if concept mastered!
      if (result.isMastered) {
        sounds.playMasteryFanfare();
        confetti({
          particleCount: 140,
          spread: 85,
          origin: { y: 0.55 },
          colors: ['#22c55e', '#6366f1', '#eab308', '#3b82f6', '#ec4899']
        });
        if (result.xpEarned > 0) {
          handleEarnXp(result.xpEarned, 'Concept Mastered!');
        }
      } else {
        if (result.xpEarned > 0) {
          sounds.playXpGain();
          handleEarnXp(result.xpEarned, 'Practice Evaluated');
        }
      }

      // Check level up from fresh profile
      try {
        const refreshed = await api.getProfile();
        if (refreshed?.user && refreshed.user.level > oldLevel) {
          setLevelUpInfo({ level: refreshed.user.level, title: refreshed.user.title });
        }
      } catch (_) {}

      await refreshUserData();
    } catch (err: any) {
      setError(err.message || 'Evaluation failed');
    } finally {
      setEvaluating(false);
    }
  };

  const handleRetest = () => {
    // If reinforcement gave fresh targeted questions, append or swap them for the retest
    if (evaluationResult?.reinforcementData?.targeted_questions) {
      setQuestions(evaluationResult.reinforcementData.targeted_questions);
    }
    setAnswers({});
    setEvaluationResult(null);
    setMode('practice');
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-brand-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-bold text-slate-500">Preparing Socratic lesson with Gemini...</p>
        </div>
      </div>
    );
  }

  if (error || !topic || !lesson) {
    return (
      <div className="max-w-xl mx-auto my-16 p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
        <h2 className="text-lg font-bold text-slate-900 dark:text-white">Unable to Load Topic</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400">{error || 'Topic not found'}</p>
        <button
          onClick={onBackToRoadmap}
          className="px-5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-xs font-bold"
        >
          Return to Roadmap
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 pb-20">
      {/* Top Workspace Header */}
      <div className="sticky top-16 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <button
            onClick={onBackToRoadmap}
            className="flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span className="hidden sm:inline">Back to Roadmap</span>
          </button>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl">
            <button
              onClick={() => setMode('teach')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                mode === 'teach'
                  ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Step 1: Teach</span>
            </button>

            <button
              onClick={() => setMode('practice')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                mode === 'practice'
                  ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Step 2: Practice ({questions.length})</span>
            </button>

            {evaluationResult && (
              <button
                onClick={() => setMode('result')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-extrabold transition-all flex items-center gap-1.5 ${
                  mode === 'result'
                    ? 'bg-white dark:bg-slate-700 text-brand-600 dark:text-brand-400 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Award className="w-3.5 h-3.5" />
                <span>Evaluation</span>
              </button>
            )}
          </div>

          {/* Mastery Status Pill */}
          <div className="flex items-center gap-2">
            <span className={`text-[11px] font-extrabold px-3 py-1 rounded-full uppercase tracking-wider ${
              topic.mastery_status === 'mastered'
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/80 dark:text-emerald-300'
                : topic.mastery_status === 'needs_revision'
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/80 dark:text-amber-300'
                : 'bg-blue-100 text-blue-800 dark:bg-blue-950/80 dark:text-blue-300'
            }`}>
              {topic.mastery_status.replace('_', ' ')}
            </span>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-8 animate-fade-in">
        {/* Topic Title Card */}
        <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-2">
          <div className="flex items-center gap-2 text-xs font-extrabold text-brand-600 dark:text-brand-400 uppercase tracking-wider">
            <Compass className="w-4 h-4" />
            <span>Target Concept</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
            {topic.title}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            {topic.description} • Estimated ~{topic.estimated_minutes} mins • Difficulty: <span className="capitalize font-semibold">{topic.difficulty}</span>
          </p>
        </div>

        {/* ============================================================== */}
        {/* STEP 1: TEACH MODE                                            */}
        {/* ============================================================== */}
        {mode === 'teach' && (
          <div className="space-y-6">
            {/* Concept Summary Banner */}
            <div className="p-6 rounded-3xl bg-gradient-to-r from-brand-50 to-emerald-50 dark:from-brand-950/40 dark:to-emerald-950/20 border border-brand-200/80 dark:border-brand-800/40 space-y-2">
              <div className="flex items-center gap-2 text-brand-700 dark:text-brand-300">
                <Brain className="w-5 h-5" />
                <span className="text-xs font-extrabold uppercase tracking-wide">
                  Core Concept Essence
                </span>
              </div>
              <div className="text-sm sm:text-base font-semibold text-slate-800 dark:text-slate-200 leading-relaxed">
                <FormattedText content={lesson.concept_summary} />
              </div>
            </div>

            {/* Educational Concept Illustration & Visual Diagram */}
            <EducationalIllustration
              topicTitle={topic.title}
              conceptSummary={lesson.concept_summary}
            />

            {/* Detailed Explanation */}
            <div className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="text-lg font-extrabold text-slate-900 dark:text-white flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-brand-500" />
                In-Depth Breakdown
              </h3>
              <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                <FormattedText content={lesson.detailed_explanation} />
              </div>
            </div>

            {/* Interactive Doubt Solver Box (Clear doubts right here!) */}
            <DoubtSolverBox
              topicId={topicId}
              topicTitle={topic.title}
              onXpEarned={(amt) => handleEarnXp(amt, 'Curiosity Bonus')}
            />

            {/* Intuitive Analogies */}
            {lesson.analogies && lesson.analogies.length > 0 && (
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
                  <Lightbulb className="w-5 h-5" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wide">
                    Intuitive Mental Models & Analogies
                  </h3>
                </div>
                <div className="space-y-2">
                  {lesson.analogies.map((an, i) => (
                    <div key={i} className="p-4 rounded-2xl bg-indigo-50/50 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/40 text-xs sm:text-sm text-indigo-900 dark:text-indigo-200 leading-relaxed flex items-start gap-2.5">
                      <span className="shrink-0 text-base">💡</span>
                      <div className="flex-1"><FormattedText content={an} /></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Real World Examples */}
            {lesson.real_world_examples && lesson.real_world_examples.length > 0 && (
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 className="w-5 h-5" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wide">
                    Real-World Practical Applications
                  </h3>
                </div>
                <div className="space-y-2">
                  {lesson.real_world_examples.map((ex, i) => (
                    <div key={i} className="p-4 rounded-2xl bg-emerald-50/50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/40 text-xs sm:text-sm text-emerald-900 dark:text-emerald-200 leading-relaxed flex items-start gap-2.5">
                      <span className="shrink-0 text-base">⚡</span>
                      <div className="flex-1"><FormattedText content={ex} /></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Common Misconceptions to Avoid */}
            {lesson.common_misconceptions && lesson.common_misconceptions.length > 0 && (
              <div className="p-6 rounded-3xl bg-white dark:bg-slate-900 border border-rose-200/80 dark:border-rose-900/40 shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-5 h-5" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wide">
                    Common Misconceptions to Avoid
                  </h3>
                </div>
                <div className="space-y-2">
                  {lesson.common_misconceptions.map((mis, i) => (
                    <div key={i} className="p-4 rounded-2xl bg-rose-50/50 dark:bg-rose-950/30 border border-rose-100 dark:border-rose-900/40 text-xs sm:text-sm text-rose-900 dark:text-rose-200 leading-relaxed flex items-start gap-2.5">
                      <span className="shrink-0 text-base">⚠️</span>
                      <div className="flex-1"><FormattedText content={mis} /></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Key Takeaways & Proceed Button */}
            <div className="p-6 rounded-3xl bg-slate-900 dark:bg-slate-800 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-6 shadow-xl">
              <div>
                <h4 className="font-extrabold text-sm mb-2 text-brand-400">
                  Ready to test your comprehension?
                </h4>
                <p className="text-xs text-slate-300 max-w-lg leading-relaxed">
                  Step 2 presents {questions.length} diagnostic questions. You must meet the {customThreshold}% mastery threshold to unlock the next chapter.
                </p>
              </div>

              <button
                onClick={handleProceedToPractice}
                className="px-6 py-3.5 rounded-2xl bg-brand-500 hover:bg-brand-600 text-white font-extrabold text-sm shadow-lg shadow-brand-500/30 transition-all flex items-center justify-center gap-2 active:scale-95 shrink-0"
              >
                <span>Proceed to Practice (+25 XP)</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 2: PRACTICE MODE                                         */}
        {/* ============================================================== */}
        {mode === 'practice' && (
          <div className="space-y-8 animate-fade-in">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs font-bold text-slate-500">
              <span>{questions.length} Questions</span>
              <span>Pass Threshold: {customThreshold}%</span>
            </div>

            <div className="space-y-6">
              {questions.map((q, qIndex) => {
                const currentAnswer = answers[q.id];

                return (
                  <div
                    key={q.id}
                    className="p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <span className="w-7 h-7 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-extrabold text-xs flex items-center justify-center">
                        {qIndex + 1}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 uppercase tracking-wider">
                        {q.question_type.replace('_', ' ')}
                      </span>
                    </div>

                    <div className="font-extrabold text-base text-slate-900 dark:text-white leading-relaxed">
                      <FormattedText content={q.question_text} />
                    </div>

                    {/* MCQ Options */}
                    {q.question_type === 'mcq' && (
                      <div className="space-y-2.5 pt-2">
                        {q.options.map((opt, optIdx) => {
                          const isSelected = currentAnswer === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => handleSelectOption(q.id, optIdx)}
                              className={`w-full p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-3 ${
                                isSelected
                                  ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-900 dark:text-brand-200 ring-2 ring-brand-500 shadow-xs'
                                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <div className="flex-1"><FormattedText content={opt} inline /></div>
                              <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${
                                isSelected ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-300 dark:border-slate-700'
                              }`}>
                                {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* True / False Options */}
                    {q.question_type === 'true_false' && (
                      <div className="grid grid-cols-2 gap-3 pt-2">
                        {['True', 'False'].map((opt, optIdx) => {
                          const isSelected = currentAnswer === optIdx;
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => handleSelectOption(q.id, optIdx)}
                              className={`p-4 rounded-2xl border font-bold text-sm text-center transition-all ${
                                isSelected
                                  ? 'border-brand-500 bg-brand-500 text-white shadow-md shadow-brand-500/25 ring-2 ring-brand-500'
                                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-900'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Multi-Select Options */}
                    {q.question_type === 'multi_select' && (
                      <div className="space-y-2.5 pt-2">
                        <span className="text-[11px] text-slate-400 block mb-1">
                          Select all that apply:
                        </span>
                        {q.options.map((opt, optIdx) => {
                          const isSelected = Array.isArray(currentAnswer) && currentAnswer.includes(optIdx);
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              onClick={() => handleToggleMultiSelect(q.id, optIdx)}
                              className={`w-full p-4 rounded-2xl border text-left text-xs sm:text-sm font-semibold transition-all flex items-center justify-between gap-3 ${
                                isSelected
                                  ? 'border-brand-500 bg-brand-50/70 dark:bg-brand-950/40 text-brand-900 dark:text-brand-200 ring-2 ring-brand-500'
                                  : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              <div className="flex-1"><FormattedText content={opt} inline /></div>
                              <div className={`w-5 h-5 rounded-lg border flex items-center justify-center shrink-0 ${
                                isSelected ? 'border-brand-500 bg-brand-500 text-white' : 'border-slate-300 dark:border-slate-700'
                              }`}>
                                {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    {/* Numerical or Fill Blank or Short Descriptive */}
                    {(q.question_type === 'fill_blank' || q.question_type === 'numerical' || q.question_type === 'short_descriptive') && (
                      <div className="pt-2">
                        <input
                          type="text"
                          value={currentAnswer || ''}
                          onChange={(e) => handleTextAnswer(q.id, e.target.value)}
                          placeholder={q.question_type === 'numerical' ? 'Enter numerical answer (e.g. 42)' : 'Type your answer here...'}
                          className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-brand-500"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Submit Quiz Bar */}
            <div className="sticky bottom-6 z-20 p-4 rounded-3xl bg-slate-900/90 dark:bg-slate-800/90 backdrop-blur-md text-white flex items-center justify-between gap-4 shadow-2xl">
              <div className="text-xs text-slate-300 pl-2">
                <span>{Object.keys(answers).length} / {questions.length} questions answered</span>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMode('teach')}
                  className="px-4 py-2.5 rounded-xl text-xs font-bold text-slate-300 hover:text-white"
                >
                  Review Lesson
                </button>

                <button
                  type="button"
                  disabled={evaluating}
                  onClick={handleSubmitQuiz}
                  className="px-6 py-3 rounded-2xl bg-brand-500 hover:bg-brand-600 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-brand-500/30 flex items-center gap-2 active:scale-95 transition-all"
                >
                  {evaluating ? (
                    <>
                      <Sparkles className="w-4 h-4 animate-spin" />
                      Diagnosing Answers...
                    </>
                  ) : (
                    <>
                      <span>Submit for Evaluation</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ============================================================== */}
        {/* STEP 3 & 4: EVALUATION & REINFORCEMENT MODE                    */}
        {/* ============================================================== */}
        {mode === 'result' && evaluationResult && (
          <div className="space-y-8 animate-fade-in">
            {/* Score & Mastery Banner */}
            <div className={`p-8 rounded-3xl border shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 ${
              evaluationResult.isMastered
                ? 'bg-gradient-to-r from-emerald-600 to-brand-600 text-white border-emerald-500/40 shadow-emerald-500/20'
                : 'bg-gradient-to-r from-amber-600 to-orange-600 text-white border-amber-500/40 shadow-amber-500/20'
            }`}>
              <div className="space-y-2">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 backdrop-blur-sm text-white font-bold text-xs">
                  {evaluationResult.isMastered ? (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Concept Mastered!</span>
                    </>
                  ) : (
                    <>
                      <RotateCcw className="w-4 h-4" />
                      <span>Reinforcement Required</span>
                    </>
                  )}
                </div>

                <h2 className="text-3xl font-black">
                  Score: {evaluationResult.scorePercentage}%
                </h2>

                <div className="text-xs sm:text-sm text-white/90 max-w-xl">
                  <FormattedText content={evaluationResult.feedbackSummary} />
                </div>

                {evaluationResult.xpEarned > 0 && (
                  <div className="text-xs font-extrabold text-amber-200 flex items-center gap-1.5 pt-1">
                    <Award className="w-4 h-4" />
                    <span>+{evaluationResult.xpEarned} XP Earned!</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col sm:flex-row items-center gap-3 self-start md:self-auto">
                {evaluationResult.isMastered && evaluationResult.nextAvailableTopicId ? (
                  <button
                    onClick={() => onNextTopic(evaluationResult.nextAvailableTopicId!)}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white text-emerald-800 font-extrabold text-sm shadow-md hover:bg-slate-100 transition-all flex items-center justify-center gap-2"
                  >
                    <span>Next Lesson</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                ) : !evaluationResult.isMastered ? (
                  <button
                    onClick={handleRetest}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white text-amber-900 font-extrabold text-sm shadow-md hover:bg-slate-100 transition-all flex items-center justify-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Retest with Fresh Questions</span>
                  </button>
                ) : (
                  <button
                    onClick={onBackToRoadmap}
                    className="w-full sm:w-auto px-6 py-3.5 rounded-2xl bg-white text-emerald-800 font-extrabold text-sm shadow-md hover:bg-slate-100 transition-all"
                  >
                    View Completed Roadmap
                  </button>
                )}
              </div>
            </div>

            {/* STEP 4: REINFORCEMENT SECTION (When struggling) */}
            {evaluationResult.needsReinforcement && evaluationResult.reinforcementData && (
              <div className="p-6 sm:p-8 rounded-3xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-300 dark:border-amber-800/80 shadow-md space-y-4">
                <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400">
                  <ShieldCheck className="w-5 h-5" />
                  <h3 className="text-sm font-extrabold uppercase tracking-wide">
                    Step 4: AI Misconception Diagnosis & Alternative Explanation
                  </h3>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/50 space-y-2">
                  <h4 className="font-extrabold text-xs text-amber-600 uppercase tracking-wide">
                    Alternative Pedagogical Breakdown
                  </h4>
                  <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    <FormattedText content={evaluationResult.reinforcementData.alternative_explanation} />
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/50 space-y-2">
                  <h4 className="font-extrabold text-xs text-indigo-600 uppercase tracking-wide">
                    Simpler Mental Model
                  </h4>
                  <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed flex items-start gap-2">
                    <span className="shrink-0 text-base">💡</span>
                    <div className="flex-1">
                      <FormattedText content={evaluationResult.reinforcementData.simpler_analogy} inline />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    onClick={handleRetest}
                    className="px-6 py-3 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-extrabold text-xs shadow-md shadow-amber-500/20 flex items-center gap-2"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Proceed to Step 5: Retest</span>
                  </button>
                </div>
              </div>
            )}

            {/* Detailed Question Answers Feedback */}
            <div className="space-y-4">
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                Detailed Answers Breakdown
              </h3>

              <div className="space-y-4">
                {questions.map((q) => {
                  const evalItem = evaluationResult.detailedResults.find(d => d.questionId === q.id);
                  const isCorrect = evalItem?.isCorrect;

                  return (
                    <div
                      key={q.id}
                      className={`p-6 rounded-3xl border transition-all space-y-3 ${
                        isCorrect
                          ? 'bg-emerald-50/30 dark:bg-emerald-950/20 border-emerald-200 dark:border-emerald-800/60'
                          : 'bg-rose-50/40 dark:bg-rose-950/20 border-rose-200 dark:border-rose-900/60'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2">
                          {isCorrect ? (
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                          )}
                          <h4 className="font-bold text-sm text-slate-900 dark:text-white">
                            <FormattedText content={q.question_text} inline />
                          </h4>
                        </div>

                        <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded-full uppercase tracking-wider shrink-0 ${
                          isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {isCorrect ? 'Correct' : 'Needs Review'}
                        </span>
                      </div>

                      {/* Evaluator feedback */}
                      <div className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pl-7">
                        <FormattedText content={evalItem?.feedback || 'Evaluated.'} />
                      </div>

                      {evalItem?.misconception && (
                        <div className="ml-7 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900 text-amber-800 dark:text-amber-300 text-xs">
                          <span className="font-bold">Detected Misconception:</span> <FormattedText content={evalItem.misconception} inline />
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Clear Doubts After Evaluation */}
            <DoubtSolverBox
              topicId={topicId}
              topicTitle={topic.title}
              onXpEarned={(amt) => handleEarnXp(amt, 'Curiosity Bonus')}
            />
          </div>
        )}
      </div>

      {/* Satisfying XP Gain & Level Up Notification Overlay */}
      <CelebrationOverlay
        xpGain={xpGain}
        levelUpInfo={levelUpInfo}
        onCloseLevelUp={() => setLevelUpInfo(null)}
      />
    </div>
  );
};
