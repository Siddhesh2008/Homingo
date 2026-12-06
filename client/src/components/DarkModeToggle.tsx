import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface DarkModeToggleProps {
  showLabel?: boolean;
  className?: string;
}

export const DarkModeToggle: React.FC<DarkModeToggleProps> = ({
  showLabel = false,
  className = ''
}) => {
  const { darkMode, toggleDarkMode } = useAuth();

  return (
    <button
      type="button"
      onClick={toggleDarkMode}
      className={`relative inline-flex items-center gap-2 p-1.5 sm:px-3 sm:py-1.5 rounded-full border transition-all duration-300 active:scale-95 ${
        darkMode
          ? 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-750 shadow-sm'
          : 'bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200 shadow-sm'
      } ${className}`}
      title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
      aria-label="Toggle dark mode"
    >
      <div
        className={`w-5 h-5 rounded-full flex items-center justify-center transition-transform duration-300 ${
          darkMode ? 'text-amber-400 rotate-0' : 'text-slate-600 -rotate-12'
        }`}
      >
        {darkMode ? (
          <Moon className="w-4 h-4 fill-amber-400 text-amber-400" />
        ) : (
          <Sun className="w-4 h-4 text-amber-500 fill-amber-500" />
        )}
      </div>

      {showLabel && (
        <span className="text-xs font-bold select-none pr-1">
          {darkMode ? 'Dark' : 'Light'}
        </span>
      )}
    </button>
  );
};
