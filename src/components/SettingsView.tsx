import React, { useState } from 'react';
import {
  Check,
  Database,
  Download,
  LogIn,
  LogOut,
  Palette,
  RotateCcw,
  Sparkles,
  Trash2,
  User as UserIcon,
} from 'lucide-react';
import {
  ACCENT_PRESETS,
  WALLPAPER_PRESETS,
  type CurrencyCode,
  type ThemeMode,
  type UserProfile,
} from '../types/trading';

interface SettingsViewProps {
  profile: UserProfile;
  isSignedIn: boolean;
  userEmail?: string | null;
  userPhotoUrl?: string | null;
  onUpdateProfile: (patch: Partial<Omit<UserProfile, 'ownerId'>>) => void;
  onSignIn: () => void;
  onSignOut: () => void;
  onExportCsv: () => void;
  onSeedSampleData: () => Promise<void> | void;
  onResetDemoData: () => void;
  onClearAllData: () => Promise<void> | void;
  hasData: boolean;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  profile,
  isSignedIn,
  userEmail,
  userPhotoUrl,
  onUpdateProfile,
  onSignIn,
  onSignOut,
  onExportCsv,
  onSeedSampleData,
  onResetDemoData,
  onClearAllData,
  hasData,
}) => {
  const [nameDraft, setNameDraft] = useState(profile.displayName);
  const [goalDraft, setGoalDraft] = useState(String(profile.monthlyPayoutGoal));
  const [capDraft, setCapDraft] = useState(String(profile.monthlySpendCap));
  const [seeding, setSeeding] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  const initials =
    profile.displayName
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase())
      .join('') || 'LP';

  const commitGoals = () => {
    const cleanName = nameDraft.trim() || 'Trader';
    const cleanGoal = Math.max(100, Number(goalDraft) || 10000);
    const cleanCap = Math.max(50, Number(capDraft) || 1500);
    onUpdateProfile({
      displayName: cleanName,
      monthlyPayoutGoal: cleanGoal,
      monthlySpendCap: cleanCap,
    });
  };

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await onSeedSampleData();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
          Settings
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
          Customize your glass workspace, trading targets, and cloud sync
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Profile & Navigation Column */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="glass-panel rounded-[24px] p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center bg-slate-900 dark:bg-white text-white dark:text-slate-950 font-display font-bold text-sm shrink-0">
                {isSignedIn && userPhotoUrl ? (
                  <img
                    src={userPhotoUrl}
                    alt={profile.displayName}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials
                )}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold text-slate-950 dark:text-white truncate">
                  {profile.displayName}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {isSignedIn ? userEmail || 'Google Cloud Synced' : 'Local Preview Mode'}
                </p>
              </div>
            </div>

            {isSignedIn ? (
              <button
                type="button"
                onClick={onSignOut}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-900/7 dark:bg-white/8 hover:bg-slate-900/12 dark:hover:bg-white/14 text-xs font-semibold text-slate-800 dark:text-slate-200 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            ) : (
              <button
                type="button"
                onClick={onSignIn}
                className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-accent text-white text-xs font-semibold shadow-sm transition-transform active:scale-[0.98] cursor-pointer"
              >
                <LogIn className="w-3.5 h-3.5" />
                Sign In with Google to Sync
              </button>
            )}
          </div>

          <nav className="glass-panel rounded-[24px] p-2.5 space-y-1">
            {[
              { id: 'sec-profile', label: 'Profile & Targets', icon: UserIcon },
              { id: 'sec-appearance', label: 'Appearance', icon: Palette },
              { id: 'sec-data', label: 'Data & Export', icon: Database },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-900/6 dark:hover:bg-white/8 transition-colors"
                >
                  <Icon className="w-4 h-4 text-accent shrink-0" />
                  <span>{item.label}</span>
                </a>
              );
            })}
          </nav>
        </aside>

        {/* Right Settings Panels */}
        <div className="lg:col-span-8 space-y-5">
          {/* Profile & Goals */}
          <section id="sec-profile" className="glass-panel rounded-[24px] p-6 space-y-5">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                Profile & Trading Targets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Used for your dashboard greeting, activity rings, and showcase cards
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Display Name
                </span>
                <input
                  value={nameDraft}
                  maxLength={80}
                  onChange={(e) => setNameDraft(e.target.value)}
                  onBlur={commitGoals}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/5 dark:bg-white/[0.06] border border-slate-900/8 dark:border-white/10 text-sm text-slate-950 dark:text-white"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
                  Currency
                </span>
                <div className="inline-flex p-1 rounded-xl bg-slate-900/6 dark:bg-white/[0.06] gap-1 w-full">
                  {(['USD', 'EUR', 'GBP'] as CurrencyCode[]).map((code) => (
                    <button
                      key={code}
                      type="button"
                      onClick={() => onUpdateProfile({ currency: code })}
                      className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        profile.currency === code
                          ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {code}
                    </button>
                  ))}
                </div>
              </div>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Monthly Payout Goal
                </span>
                <input
                  type="number"
                  min="100"
                  step="100"
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  onBlur={commitGoals}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/5 dark:bg-white/[0.06] border border-slate-900/8 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                  Monthly Spend Cap
                </span>
                <input
                  type="number"
                  min="50"
                  step="50"
                  value={capDraft}
                  onChange={(e) => setCapDraft(e.target.value)}
                  onBlur={commitGoals}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-900/5 dark:bg-white/[0.06] border border-slate-900/8 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
                />
              </label>
            </div>
          </section>

          {/* Appearance (Theme, 10 Wallpapers, 7 Accents, Glass Controls) */}
          <section id="sec-appearance" className="glass-panel rounded-[24px] p-6 space-y-6">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                Appearance
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                The whole workspace re-tints through its glass surfaces
              </p>
            </div>

            {/* Theme */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Theme</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Auto follows your system appearance
                </p>
              </div>
              <div className="inline-flex p-1 rounded-xl bg-slate-900/6 dark:bg-white/[0.07] gap-1">
                {(['light', 'dark', 'auto'] as ThemeMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => onUpdateProfile({ theme: mode })}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      profile.theme === mode
                        ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>

            {/* Wallpaper Grid */}
            <div className="space-y-3 pt-4 border-t border-slate-900/8 dark:border-white/8">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Wallpaper</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Ambient backdrop diffused behind frosted panels
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                {WALLPAPER_PRESETS.map((wp) => {
                  const selected = profile.wallpaper === wp.id;
                  return (
                    <button
                      key={wp.id}
                      type="button"
                      onClick={() => onUpdateProfile({ wallpaper: wp.id })}
                      className="group text-center space-y-1.5 cursor-pointer"
                    >
                      <div
                        className={`relative h-16 rounded-2xl overflow-hidden border-2 transition-all p-2 flex items-center gap-1.5 ${
                          selected
                            ? 'border-[var(--accent)] ring-2 ring-[var(--accent-ring)]'
                            : 'border-white/15 group-hover:border-white/40'
                        }`}
                        style={{ background: wp.previewBg }}
                      >
                        {/* Mini glass wireframe matching the video preview cards */}
                        <div className="w-3.5 h-full rounded-md bg-white/16 border border-white/20" />
                        <div className="flex-1 h-full flex flex-col gap-1">
                          <div className="h-1/2 rounded-md bg-white/14 border border-white/15" />
                          <div className="h-1/2 rounded-md bg-white/10 border border-white/12" />
                        </div>
                        {selected && (
                          <span className="absolute bottom-1.5 right-1.5 w-4 h-4 rounded-full bg-accent text-white flex items-center justify-center shadow">
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-xs font-medium block ${
                          selected
                            ? 'text-slate-950 dark:text-white font-semibold'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {wp.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Color Swatches */}
            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-slate-900/8 dark:border-white/8">
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">Accent</p>
                <p className="text-xs text-slate-500 dark:text-slate-400 capitalize">
                  {profile.accent}
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                {ACCENT_PRESETS.map((ac) => {
                  const active = profile.accent === ac.id;
                  return (
                    <button
                      key={ac.id}
                      type="button"
                      onClick={() => onUpdateProfile({ accent: ac.id })}
                      aria-label={`Use ${ac.label} accent`}
                      className={`w-7 h-7 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                        active ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-950' : 'hover:scale-105'
                      }`}
                      style={{ backgroundColor: ac.hex }}
                    >
                      {active && <Check className="w-3.5 h-3.5 text-white" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Glass Mode & Reduce Transparency */}
            <div className="space-y-4 pt-4 border-t border-slate-900/8 dark:border-white/8">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">Glass</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Clear lets more of the ambient wallpaper show through
                  </p>
                </div>
                <div className="inline-flex p-1 rounded-xl bg-slate-900/6 dark:bg-white/[0.07] gap-1">
                  {(['clear', 'tinted'] as const).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onUpdateProfile({ glassMode: g })}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold capitalize transition-colors cursor-pointer ${
                        profile.glassMode === g
                          ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    Reduce transparency
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Solid surfaces with no backdrop blur
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={profile.reduceTransparency}
                  onClick={() =>
                    onUpdateProfile({ reduceTransparency: !profile.reduceTransparency })
                  }
                  className={`relative w-11 h-6 rounded-full transition-colors cursor-pointer ${
                    profile.reduceTransparency ? 'bg-accent' : 'bg-slate-300 dark:bg-white/20'
                  }`}
                >
                  <span
                    className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
                      profile.reduceTransparency ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>
          </section>

          {/* Data & Export */}
          <section id="sec-data" className="glass-panel rounded-[24px] p-6 space-y-3">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">Data</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isSignedIn
                  ? 'Your accounts, spends, and payouts sync automatically to Firebase.'
                  : 'Running in local preview mode. Sign in with Google to save to the cloud.'}
              </p>
            </div>

            <div className="divide-y divide-slate-900/8 dark:divide-white/8 pt-1">
              <div className="py-3 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    Export spends & payouts as CSV
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Download a spreadsheet-ready ledger for tax or accounting review
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onExportCsv}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/7 dark:bg-white/10 hover:bg-slate-900/12 dark:hover:bg-white/16 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>
              </div>

              {isSignedIn ? (
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      Load sample trading portfolio
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Populate your cloud workspace with starter prop accounts and payouts
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={seeding || profile.seededDemo}
                    onClick={handleSeed}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent-soft text-accent text-xs font-semibold disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    {profile.seededDemo ? 'Samples Loaded' : seeding ? 'Loading...' : 'Load Samples'}
                  </button>
                </div>
              ) : (
                <div className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-medium text-slate-900 dark:text-white">
                      Reset demo workspace
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Restore original sample prop accounts and cashflow entries
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={onResetDemoData}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900/7 dark:bg-white/10 hover:bg-slate-900/12 dark:hover:bg-white/16 text-xs font-semibold text-slate-900 dark:text-white cursor-pointer whitespace-nowrap"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset Demo
                  </button>
                </div>
              )}

              {/* Clear All Data */}
              <div className="py-3 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">
                    Clear all data
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Permanently remove all trading accounts, spends, and payouts to start fresh
                  </p>
                </div>

                {confirmClear ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={clearing}
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-900/8 dark:hover:bg-white/10 cursor-pointer whitespace-nowrap"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={clearing}
                      onClick={async () => {
                        setClearing(true);
                        try {
                          await onClearAllData();
                          setConfirmClear(false);
                        } finally {
                          setClearing(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer whitespace-nowrap"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {clearing ? 'Clearing...' : 'Confirm Clear'}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={!hasData}
                    onClick={() => setConfirmClear(true)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-500/12 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 text-xs font-semibold disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Clear Data
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
