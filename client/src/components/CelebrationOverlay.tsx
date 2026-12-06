import React, { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { Award, Zap, Sparkles, CheckCircle2, ArrowRight } from 'lucide-react';
import { sounds } from '../services/soundEffects';

interface CelebrationOverlayProps {
  xpGain: { amount: number; message: string; id: number } | null;
  levelUpInfo: { level: number; title: string } | null;
  onCloseLevelUp?: () => void;
}

export const CelebrationOverlay: React.FC<CelebrationOverlayProps> = ({
  xpGain,
  levelUpInfo,
  onCloseLevelUp
}) => {
  const [visibleXp, setVisibleXp] = useState<{ amount: number; message: string } | null>(null);

  useEffect(() => {
    if (xpGain && xpGain.amount > 0) {
      setVisibleXp({ amount: xpGain.amount, message: xpGain.message });
      sounds.playXpGain();

      const timer = setTimeout(() => {
        setVisibleXp(null);
      }, 3500);
      return () => clearTimeout(timer);
    }
  }, [xpGain]);

  useEffect(() => {
    if (levelUpInfo) {
      sounds.playLevelUp();
      // Epic confetti burst
      confetti({
        particleCount: 150,
        spread: 100,
        origin: { y: 0.5 },
        colors: ['#22c55e', '#6366f1', '#eab308', '#ec4899', '#3b82f6']
      });
    }
  }, [levelUpInfo]);

  return (
    <>
      {/* Floating XP Pill */}
      {visibleXp && (
        <div className="fixed top-20 right-6 z-50 pointer-events-none animate-bounce-subtle">
          <div className="px-5 py-2.5 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white font-black text-sm shadow-xl shadow-amber-500/30 flex items-center gap-2.5 border-2 border-white/40 backdrop-blur-md">
            <Zap className="w-4 h-4 fill-white" />
            <span>+{visibleXp.amount} XP!</span>
            <span className="text-xs font-semibold text-white/90">• {visibleXp.message}</span>
          </div>
        </div>
      )}

      {/* Level Up Full Modal */}
      {levelUpInfo && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-gradient-to-b from-indigo-900 to-slate-900 p-8 text-center text-white border-2 border-indigo-500/50 shadow-2xl relative overflow-hidden">
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-indigo-500/30 rounded-full blur-2xl" />
            <div className="absolute -bottom-10 -left-10 w-40 h-40 bg-brand-500/30 rounded-full blur-2xl" />

            <div className="relative z-10 space-y-4">
              <div className="w-20 h-20 mx-auto rounded-3xl bg-gradient-to-tr from-amber-400 to-yellow-500 flex items-center justify-center text-slate-950 shadow-xl shadow-amber-500/30">
                <Award className="w-10 h-10" />
              </div>

              <div className="space-y-1">
                <span className="text-xs font-black uppercase tracking-widest text-amber-400">
                  🎉 Level Up Achieved!
                </span>
                <h3 className="text-3xl font-black">
                  Level {levelUpInfo.level}
                </h3>
                <p className="text-lg font-bold text-indigo-300">
                  "{levelUpInfo.title}"
                </p>
              </div>

              <p className="text-xs text-slate-300 max-w-xs mx-auto leading-relaxed">
                Your dedication to true understanding has unlocked new mastery standing and title prestige.
              </p>

              <button
                type="button"
                onClick={onCloseLevelUp}
                className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-brand-500 to-emerald-500 hover:from-brand-600 hover:to-emerald-600 font-extrabold text-sm text-white shadow-lg shadow-brand-500/30 transition-all flex items-center justify-center gap-2 active:scale-95"
              >
                <span>Continue Mastering</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
