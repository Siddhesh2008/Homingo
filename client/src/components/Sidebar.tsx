import React from 'react';
import { 
  LayoutDashboard, 
  Map, 
  UploadCloud, 
  BarChart3, 
  Settings,
  Sparkles,
  BookOpen
} from 'lucide-react';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab }) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'roadmaps', label: 'My Learning', icon: Map },
    { id: 'upload', label: 'Upload Material', icon: UploadCloud },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <aside className="w-full md:w-64 md:shrink-0 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col justify-between p-4 transition-colors">
      <div className="space-y-6">
        <div className="px-3 py-2 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
          Learning Menu
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3.5 px-4 py-3 rounded-2xl font-bold text-sm transition-all text-left ${
                  isActive
                    ? 'bg-brand-500 text-white shadow-md shadow-brand-500/25 dark:shadow-brand-500/10 scale-[1.02]'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className={`w-5 h-5 ${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500'}`} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Motivational Learning Card */}
      <div className="hidden md:block p-4 rounded-2xl bg-gradient-to-br from-brand-50 to-emerald-100/50 dark:from-brand-950/40 dark:to-emerald-900/20 border border-brand-200/60 dark:border-brand-800/40 text-slate-800 dark:text-slate-200 text-sm">
        <div className="flex items-center gap-2 mb-2">
          <Sparkles className="w-4 h-4 text-brand-600 dark:text-brand-400 fill-brand-600/30" />
          <span className="font-extrabold text-xs uppercase tracking-wide text-brand-700 dark:text-brand-300">
            Mastery Rule
          </span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
          "Don't move forward just because you finished a lesson. Move forward because you demonstrated mastery."
        </p>
      </div>
    </aside>
  );
};
