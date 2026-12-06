import React, { useState } from 'react';
import { Sparkles, Send, MessageCircle, HelpCircle, Lightbulb, CheckCircle2, User as UserIcon } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { FormattedText } from './FormattedText';
import { sounds } from '../services/soundEffects';

interface DoubtItem {
  question: string;
  answer: string;
  timestamp: string;
}

interface DoubtSolverBoxProps {
  topicId: string;
  topicTitle: string;
  onXpEarned?: (amount: number) => void;
  className?: string;
}

export const DoubtSolverBox: React.FC<DoubtSolverBoxProps> = ({
  topicId,
  topicTitle,
  onXpEarned,
  className = ''
}) => {
  const { refreshUserData } = useAuth();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [doubts, setDoubts] = useState<DoubtItem[]>([]);
  const [error, setError] = useState('');

  const quickPrompts = [
    'Can you explain this with a simpler analogy?',
    'Why is this useful in the real world?',
    'What is the most common mistake students make here?',
    'Give me a concrete step-by-step example'
  ];

  const handleAsk = async (textToAsk?: string) => {
    const q = (textToAsk || question).trim();
    if (!q) return;

    setLoading(true);
    setError('');

    try {
      const res = await api.askDoubt(topicId, q);

      // Play joyful clarity sound
      sounds.playDoubtSolved();

      setDoubts(prev => [
        {
          question: q,
          answer: res.answer,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        },
        ...prev
      ]);

      setQuestion('');

      // Award XP callback & refresh user context
      if (res.xpEarned > 0 && onXpEarned) {
        onXpEarned(res.xpEarned);
      }
      await refreshUserData();
    } catch (err: any) {
      setError(err.message || 'Failed to solve doubt. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`p-6 sm:p-8 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm space-y-6 ${className}`}>
      {/* Title */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-indigo-600 dark:text-indigo-400">
          <MessageCircle className="w-5 h-5" />
          <h3 className="text-base font-extrabold uppercase tracking-wide">
            Ask C3 — Clear Your Doubts Here
          </h3>
        </div>
        <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
          +5 XP per doubt asked
        </span>
      </div>

      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed -mt-2">
        Confused about a formula, definition, or step in <span className="font-semibold text-slate-800 dark:text-slate-200">{topicTitle}</span>? Ask directly and your AI tutor will explain it from scratch with clear analogies.
      </p>

      {/* Suggested Prompts Pills */}
      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-[11px] font-bold text-slate-400 flex items-center gap-1">
          <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
          Suggested:
        </span>
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            type="button"
            disabled={loading}
            onClick={() => handleAsk(qp)}
            className="text-[11px] font-semibold px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 transition-colors"
          >
            "{qp}"
          </button>
        ))}
      </div>

      {/* Input box */}
      <form onSubmit={(e) => { e.preventDefault(); handleAsk(); }} className="space-y-3">
        <div className="relative">
          <textarea
            rows={2}
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={`Ask any doubt about ${topicTitle}... (e.g. 'Can you give me a simple example of this concept?')`}
            className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/60 text-slate-900 dark:text-white text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 transition-colors resize-none"
          />
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 text-xs font-semibold">
            {error}
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={loading || !question.trim()}
            className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-extrabold text-xs shadow-md shadow-indigo-600/25 flex items-center gap-2 active:scale-95 transition-all"
          >
            {loading ? (
              <>
                <Sparkles className="w-4 h-4 animate-spin" />
                <span>Thinking with Gemini...</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Ask My Tutor</span>
              </>
            )}
          </button>
        </div>
      </form>

      {/* Q&A Doubt Thread */}
      {doubts.length > 0 && (
        <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h4 className="font-extrabold text-xs uppercase tracking-wider text-slate-500">
            Resolved Doubts in This Session ({doubts.length})
          </h4>

          <div className="space-y-4">
            {doubts.map((d, i) => (
              <div key={i} className="p-4 sm:p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/60 space-y-3 animate-fade-in">
                {/* Question Header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900/60 text-indigo-700 dark:text-indigo-300 font-extrabold text-xs flex items-center justify-center">
                      Q
                    </span>
                    <span className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-white">
                      {d.question}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0">{d.timestamp}</span>
                </div>

                {/* AI Tutor Answer */}
                <div className="pl-8 pt-1 border-l-2 border-indigo-400 dark:border-indigo-600 space-y-2">
                  <div className="flex items-center gap-1.5 text-brand-600 dark:text-brand-400 text-xs font-bold">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>C3 Tutor Explanation:</span>
                  </div>
                  <div className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                    <FormattedText content={d.answer} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
