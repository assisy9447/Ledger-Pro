import React from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Briefcase,
  Home,
  LogIn,
  Settings,
} from 'lucide-react';
import { type ActiveTab } from '../types/trading';

interface SidebarRailProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  userPhotoUrl?: string | null;
  userName: string;
  isSignedIn: boolean;
  onAuthClick: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'overview', label: 'Overview', icon: Home },
  { id: 'accounts', label: 'Accounts', icon: Briefcase },
  { id: 'ledger', label: 'Ledger', icon: ArrowLeftRight },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export const SidebarRail: React.FC<SidebarRailProps> = ({
  activeTab,
  onSelectTab,
  userPhotoUrl,
  userName,
  isSignedIn,
  onAuthClick,
}) => {
  const initials = userName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('') || 'LP';

  return (
    <>
      {/* Desktop Floating Glass Rail */}
      <aside className="hidden md:flex fixed left-4 top-1/2 -translate-y-1/2 z-40 flex-col items-center justify-between py-3 px-2 rounded-[26px] glass-rail gap-3">
        <button
          type="button"
          onClick={() => onSelectTab('overview')}
          title="Ledger Pro"
          aria-label="Ledger Pro home"
          className="w-10 h-10 rounded-2xl flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-display font-extrabold text-sm tracking-tight cursor-pointer transition-transform hover:scale-105"
        >
          LP
        </button>

        <nav className="flex flex-col items-center gap-1.5 py-2 border-y border-slate-900/8 dark:border-white/8">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                title={item.label}
                aria-label={item.label}
                aria-current={active ? 'page' : undefined}
                className={`group relative w-11 h-11 rounded-2xl flex items-center justify-center transition-all duration-150 cursor-pointer ${
                  active
                    ? 'bg-accent text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-900/6 dark:hover:bg-white/8'
                }`}
              >
                <Icon className="w-[19px] h-[19px]" />
                <span className="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute left-14 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-900 text-white dark:bg-slate-800 whitespace-nowrap shadow-lg">
                  {item.label}
                </span>
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={onAuthClick}
          title={isSignedIn ? `${userName} · Cloud synced` : 'Sign in with Google'}
          aria-label={isSignedIn ? 'Account settings' : 'Sign in with Google'}
          className="w-10 h-10 rounded-full overflow-hidden flex items-center justify-center border border-slate-900/10 dark:border-white/15 bg-slate-200 dark:bg-slate-800 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:ring-2 hover:ring-offset-1 hover:ring-slate-400 transition-all cursor-pointer"
        >
          {isSignedIn && userPhotoUrl ? (
            <img
              src={userPhotoUrl}
              alt={userName}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          ) : isSignedIn ? (
            <span>{initials}</span>
          ) : (
            <LogIn className="w-4 h-4 text-slate-700 dark:text-slate-200" />
          )}
        </button>
      </aside>

      {/* Mobile Compact Bottom Navigation Bar (<= 10% viewport height) */}
      <nav
        aria-label="Primary navigation"
        className="md:hidden fixed bottom-3 left-3 right-3 z-40 flex items-center justify-around px-2 py-1.5 rounded-2xl glass-rail"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] px-2 rounded-xl transition-colors cursor-pointer ${
                active
                  ? 'bg-accent text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span className="text-[10px] font-medium mt-0.5 leading-none">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
