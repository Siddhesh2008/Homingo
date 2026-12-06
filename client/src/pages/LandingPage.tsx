import React from 'react';
import { 
  Sparkles, 
  Flame, 
  BrainCircuit, 
  Target, 
  CheckCircle2, 
  ArrowRight, 
  Layers, 
  Clock, 
  BookOpen, 
  Award,
  Zap,
  TrendingUp,
  ShieldCheck
} from 'lucide-react';

interface LandingPageProps {
  onGetStarted: () => void;
  onExploreDemo: () => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({ onGetStarted, onExploreDemo }) => {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 pb-20 lg:pt-20 lg:pb-28">
        {/* Subtle background glow */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-brand-500/15 dark:bg-brand-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-brand-100 dark:bg-brand-950/60 border border-brand-200 dark:border-brand-800 text-brand-700 dark:text-brand-300 font-bold text-xs shadow-sm mb-6 animate-bounce-subtle">
            <Sparkles className="w-3.5 h-3.5 text-brand-600 dark:text-brand-400" />
            <span>Duolingo-Inspired Gamification + Gizmo Personalization</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-4xl mx-auto leading-tight sm:leading-none">
            A Tutor for <span className="bg-clip-text text-transparent bg-gradient-to-r from-brand-600 via-emerald-500 to-duo-green">Every Learner</span>
          </h1>

          <p className="mt-6 text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            Master subjects rather than memorizing answers. C3 is an intelligent adaptive tutoring system that diagnoses misconceptions, dynamically adjusts to your deadlines, and keeps you hooked.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
            <button
              onClick={onGetStarted}
              className="w-full sm:w-auto px-8 py-4 rounded-2xl bg-gradient-to-r from-brand-500 to-duo-green hover:opacity-95 text-white font-extrabold text-base shadow-xl shadow-brand-500/25 transition-all transform active:scale-95 flex items-center justify-center gap-3"
            >
              <span>Get Started Free</span>
              <ArrowRight className="w-5 h-5" />
            </button>

            <button
              onClick={onExploreDemo}
              className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-brand-400 text-slate-800 dark:text-slate-200 font-bold text-base shadow-sm transition-all flex items-center justify-center gap-2.5"
            >
              <Sparkles className="w-4 h-4 text-indigo-500" />
              <span>Explore Live Demo (1-Click)</span>
            </button>
          </div>

          {/* Core Philosophy Banner */}
          <div className="mt-12 max-w-3xl mx-auto p-4 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-md flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400">
                The C3 Core Philosophy
              </span>
              <p className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300">
                A student should not move forward simply because they completed a lesson. They should move forward because they demonstrated sufficient understanding.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="py-16 bg-white dark:bg-slate-900/60 border-y border-slate-200/80 dark:border-slate-800 transition-colors">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              Built for Real Educational Mastery
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-500 dark:text-slate-400">
              Not a static checklist, not a generic quiz bot. A living cognitive tutor built on Google Gemini.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Feature 1 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-2xl bg-brand-500/10 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4">
                <BrainCircuit className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Document-to-Roadmap AI
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Upload PDFs, lecture slides, or lecture notes. Gemini extracts concepts, builds sequential chapters, and breaks dense material into digestible micro-learning units.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Misconception Diagnosis & Retest
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                When you make a mistake, C3 detects the exact root misconception, generates an alternative analogy, and serves fresh targeted questions to verify comprehension.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="p-6 rounded-3xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 hover:shadow-lg transition-all">
              <div className="w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">
                Deadline-Driven Pace Engine
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Inspired by adaptive optimization: enter your deadline and daily hours. If you struggle, C3 reallocates time; if the schedule is unrealistic, it proactively warns you.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* The 6-Step Mastery Cycle */}
      <section className="py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-extrabold uppercase tracking-widest text-brand-600 dark:text-brand-400">
            Pedagogical Engine
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
            The 6-Step Mastery Learning Loop
          </h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
          {[
            { step: '01', title: 'Teach', desc: 'Bite-sized concept with real-world analogies', color: 'border-brand-500/30 bg-brand-50/50 dark:bg-brand-950/20' },
            { step: '02', title: 'Practice', desc: 'MCQs, multi-select, and numericals', color: 'border-blue-500/30 bg-blue-50/50 dark:bg-blue-950/20' },
            { step: '03', title: 'Evaluate', desc: 'Detect reasoning patterns & errors', color: 'border-purple-500/30 bg-purple-50/50 dark:bg-purple-950/20' },
            { step: '04', title: 'Reinforce', desc: 'Attack misconceptions from fresh angles', color: 'border-amber-500/30 bg-amber-50/50 dark:bg-amber-950/20' },
            { step: '05', title: 'Retest', desc: 'Fresh questions to verify real growth', color: 'border-rose-500/30 bg-rose-50/50 dark:bg-rose-950/20' },
            { step: '06', title: 'Mastery', desc: 'Reach configurable 80%+ threshold', color: 'border-emerald-500/30 bg-emerald-50/50 dark:bg-emerald-950/20' },
          ].map((item) => (
            <div key={item.step} className={`p-4 rounded-2xl border ${item.color} flex flex-col justify-between`}>
              <div>
                <span className="text-xs font-black text-slate-400 dark:text-slate-500 block">
                  {item.step}
                </span>
                <h4 className="font-extrabold text-sm text-slate-900 dark:text-white mt-1 mb-1">
                  {item.title}
                </h4>
                <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Gamification & Streaks Preview */}
      <section className="py-12 bg-gradient-to-br from-brand-600 via-brand-700 to-emerald-800 text-white text-center px-4">
        <div className="max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-white font-bold text-xs mb-4">
            <Flame className="w-4 h-4 text-amber-300 fill-amber-300" />
            <span>Duolingo-Grade Habit Stacking</span>
          </div>
          <h2 className="text-2xl sm:text-4xl font-extrabold">
            Streaks, XP, and 10 Progression Titles
          </h2>
          <p className="mt-3 text-sm sm:text-base text-brand-100 max-w-xl mx-auto">
            From "Curious Beginner" to "Legendary Mind". Earn XP for genuine learning milestones, maintain streaks with calendar boundaries, and unlock badges.
          </p>
          <div className="mt-6">
            <button
              onClick={onGetStarted}
              className="px-8 py-3.5 rounded-2xl bg-white hover:bg-slate-100 text-brand-700 font-extrabold text-sm shadow-xl active:scale-95 transition-all"
            >
              Start Learning Now — It's Free
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
