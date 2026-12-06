import React from 'react';
import { 
  Flame, 
  Sparkles, 
  User as UserIcon, 
  LogOut, 
  Zap, 
  Compass,
  Settings
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DarkModeToggle } from './DarkModeToggle';

interface NavbarProps {
  onOpenAuth: () => void;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenAuth, activeTab, setActiveTab }) => {
  const { user, logout, darkMode, toggleDarkMode } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div 
          onClick={() => setActiveTab(user ? 'dashboard' : 'landing')}
          className="flex items-center gap-3 cursor-pointer group"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-brand-600 to-duo-green flex items-center justify-center text-white shadow-md shadow-brand-500/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-xl tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-slate-900 via-brand-700 to-brand-500 dark:from-white dark:via-brand-400 dark:to-brand-300">
                C3 Tutor
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-brand-100 text-brand-800 dark:bg-brand-900/60 dark:text-brand-300 uppercase tracking-wider">
                AI Adaptive
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 -mt-0.5 hidden sm:block">
              A Tutor for Every Learner
            </p>
          </div>
        </div>

        {/* Right side controls */}
        <div className="flex items-center gap-3 sm:gap-4">
          {user ? (
            <>
              {/* Daily Streak Pill */}
              <div 
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-600 dark:text-amber-400 font-bold text-sm shadow-sm cursor-help transition-all hover:bg-amber-100 dark:hover:bg-amber-900/40"
                title={`${user.currentStreak} day learning streak! Longest streak: ${user.longestStreak} days.`}
              >
                <Flame className={`w-4 h-4 ${user.currentStreak > 0 ? 'text-amber-500 fill-amber-500 animate-pulse' : 'text-slate-400'}`} />
                <span>{user.currentStreak}</span>
                <span className="text-[11px] font-medium hidden md:inline opacity-80">streak</span>
              </div>

              {/* XP & Level Badge */}
              <div 
                onClick={() => setActiveTab('settings')}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 text-indigo-600 dark:text-indigo-400 font-bold text-sm cursor-pointer hover:bg-indigo-100 dark:hover:bg-indigo-900/40 transition-all shadow-sm"
                title={`Level ${user.level}: ${user.title} (${user.xp} Total XP)`}
              >
                <Zap className="w-4 h-4 text-indigo-500 fill-indigo-500" />
                <span className="hidden sm:inline">Lvl {user.level}</span>
                <span className="px-1.5 py-0.5 rounded text-[11px] bg-indigo-200/60 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-300 font-semibold">
                  {user.xp} XP
                </span>
              </div>

              {/* Theme Toggle Pill */}
              <DarkModeToggle showLabel />

              {/* User Avatar & Logout */}
              <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => setActiveTab('settings')}
                  className="flex items-center gap-2 p-1.5 sm:px-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 transition-colors"
                  title="Profile & Settings"
                >
                  <div className="w-8 h-8 rounded-full bg-brand-500/20 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-sm">
                    {user.name.charAt(0).toUpperCase()}
                  </div>
                  <span className="text-sm font-semibold hidden lg:inline max-w-[120px] truncate">
                    {user.name}
                  </span>
                </button>

                <button
                  onClick={logout}
                  className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  title="Logout"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Theme Toggle Pill */}
              <DarkModeToggle showLabel />

              <button
                onClick={onOpenAuth}
                className="px-4 py-2 rounded-xl bg-brand-500 hover:bg-brand-600 text-white font-bold text-sm shadow-md shadow-brand-500/20 hover:shadow-lg transition-all active:scale-95"
              >
                Sign In
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
