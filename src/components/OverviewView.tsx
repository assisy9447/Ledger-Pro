import React, { useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Check,
  Plus,
} from 'lucide-react';
import {
  ACCOUNT_TAG_COLORS,
  formatCompactMoney,
  formatMoney,
  type ActiveTab,
  type CashflowEntry,
  type TradingAccount,
  type UserProfile,
} from '../types/trading';

interface OverviewViewProps {
  profile: UserProfile;
  accounts: TradingAccount[];
  entries: CashflowEntry[];
  onOpenNewEntry: (presetType?: 'spend' | 'payout', presetAccountId?: string) => void;
  onToggleEntryStatus: (entry: CashflowEntry) => void;
  onNavigate: (tab: ActiveTab) => void;
  onSelectAccount: (acc: TradingAccount) => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((target.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  profile,
  accounts,
  entries,
  onOpenNewEntry,
  onToggleEntryStatus,
  onNavigate,
  onSelectAccount,
}) => {
  const todayFormatted = useMemo(
    () =>
      new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'long',
        day: 'numeric',
      }).format(new Date()),
    []
  );

  const metrics = useMemo(() => {
    const now = new Date();
    const thirtyDaysAgo = new Date(now);
    thirtyDaysAgo.setDate(now.getDate() - 30);

    let payouts30 = 0;
    let spends30 = 0;
    let pendingPayoutsCount = 0;
    let pendingPayoutsAmount = 0;

    for (const e of entries) {
      const dt = new Date(`${e.entryDate}T00:00:00`);
      if (e.type === 'payout' && e.status === 'pending') {
        pendingPayoutsCount += 1;
        pendingPayoutsAmount += e.amount;
      }
      if (!Number.isNaN(dt.getTime()) && dt >= thirtyDaysAgo) {
        if (e.type === 'payout') payouts30 += e.amount;
        else spends30 += e.amount;
      }
    }

    const activeFunded = accounts.filter(
      (a) => a.stage === 'funded' || a.stage === 'live'
    );
    const totalAllocation = activeFunded.reduce((sum, a) => sum + a.accountSize, 0);

    return {
      payouts30,
      spends30,
      net30: payouts30 - spends30,
      pendingPayoutsCount,
      pendingPayoutsAmount,
      activeFundedCount: activeFunded.length,
      nonBreachedCount: accounts.filter((a) => a.stage !== 'breached').length,
      totalAllocation,
    };
  }, [accounts, entries]);

  // Upcoming payout windows sorted by nearest date
  const upcomingAccounts = useMemo(() => {
    return accounts
      .filter((a) => a.stage !== 'breached' && a.payoutWindowDate)
      .map((a) => ({ account: a, days: daysUntil(a.payoutWindowDate) }))
      .filter((x) => x.days !== null)
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999));
  }, [accounts]);

  const nextWindow = upcomingAccounts[0];

  // Last 6 months net cashflow bars
  const monthlyBars = useMemo(() => {
    const now = new Date();
    const months: { key: string; label: string; payouts: number; spends: number; net: number }[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-US', { month: 'short' });
      months.push({ key, label, payouts: 0, spends: 0, net: 0 });
    }
    const map = new Map(months.map((m) => [m.key, m]));
    for (const e of entries) {
      const ym = e.entryDate.slice(0, 7);
      const bucket = map.get(ym);
      if (bucket) {
        if (e.type === 'payout') bucket.payouts += e.amount;
        else bucket.spends += e.amount;
        bucket.net = bucket.payouts - bucket.spends;
      }
    }
    const maxMag = Math.max(
      1000,
      ...months.map((m) => Math.max(m.payouts, m.spends, Math.abs(m.net)))
    );
    return { months, maxMag };
  }, [entries]);

  // Activity Rings calculations
  const payoutPct = Math.min(1, metrics.payouts30 / Math.max(1, profile.monthlyPayoutGoal));
  const spendDisciplinePct = Math.min(
    1,
    Math.max(0.08, 1 - metrics.spends30 / Math.max(1, profile.monthlySpendCap * 1.25))
  );
  const fundedPct =
    metrics.nonBreachedCount > 0
      ? Math.min(1, metrics.activeFundedCount / metrics.nonBreachedCount)
      : 0;

  const recentEntries = entries.slice(0, 6);
  const firstName = profile.displayName.split(' ')[0] || 'Trader';

  return (
    <div className="space-y-6">
      {/* Greeting Header Row */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1.5">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-white">
            {getGreeting()}, {firstName}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            {todayFormatted}
            <span className="mx-2 text-slate-400 dark:text-slate-600">·</span>
            <span>{metrics.activeFundedCount} funded accounts</span>
            <span className="mx-2 text-slate-400 dark:text-slate-600">·</span>
            <span>
              {formatCompactMoney(metrics.totalAllocation, profile.currency)} active capital
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenNewEntry('payout')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-accent text-white text-sm font-semibold shadow-sm transition-transform active:scale-[0.98] cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Log Entry
          </button>
          {nextWindow && (
            <button
              type="button"
              onClick={() => onSelectAccount(nextWindow.account)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full glass-panel text-sm font-medium text-slate-800 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Calendar className="w-4 h-4 text-accent" />
              <span>
                Next: {nextWindow.account.firm}{' '}
                {nextWindow.days === 0
                  ? 'Today'
                  : nextWindow.days && nextWindow.days > 0
                  ? `in ${nextWindow.days}d`
                  : 'Open'}
              </span>
            </button>
          )}
        </div>
      </header>

      {/* Top 3-Metric Inline Strip */}
      <div className="flex flex-wrap items-baseline gap-x-10 gap-y-4 pt-1">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Payouts (30d)</p>
          <p className="font-mono-num text-2xl sm:text-[26px] font-bold text-slate-950 dark:text-white mt-0.5">
            {formatMoney(metrics.payouts30, profile.currency)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Spends (30d)</p>
          <p className="font-mono-num text-2xl sm:text-[26px] font-bold text-slate-950 dark:text-white mt-0.5">
            {formatMoney(metrics.spends30, profile.currency)}
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Net Cashflow</p>
          <p
            className={`font-mono-num text-2xl sm:text-[26px] font-bold mt-0.5 ${
              metrics.net30 >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(metrics.net30, profile.currency, true)}
          </p>
        </div>
        {metrics.pendingPayoutsCount > 0 && (
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Pending Payouts</p>
            <p className="font-mono-num text-2xl sm:text-[26px] font-bold text-amber-600 dark:text-amber-400 mt-0.5">
              {formatMoney(metrics.pendingPayoutsAmount, profile.currency)}
            </p>
          </div>
        )}
      </div>

      {/* Main 2-Column Bento Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Card 1: Activity Rings */}
        <section className="glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                Monthly Targets
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Close your trading discipline rings
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('settings')}
              className="text-xs font-medium text-accent hover:underline cursor-pointer whitespace-nowrap"
            >
              Edit goals
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-7 my-auto">
            {/* Concentric SVG Rings */}
            <div className="relative w-44 h-44 shrink-0 flex items-center justify-center">
              <svg viewBox="0 0 180 180" className="w-full h-full -rotate-90">
                {/* Outer Ring: Payout Goal */}
                <circle
                  cx="90"
                  cy="90"
                  r="74"
                  fill="none"
                  stroke="rgba(236, 72, 153, 0.16)"
                  strokeWidth="12"
                />
                <motion.circle
                  cx="90"
                  cy="90"
                  r="74"
                  fill="none"
                  stroke="#ec4899"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 74}
                  initial={{ strokeDashoffset: 2 * Math.PI * 74 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 74 * (1 - payoutPct) }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />

                {/* Middle Ring: Spend Cap Discipline */}
                <circle
                  cx="90"
                  cy="90"
                  r="57"
                  fill="none"
                  stroke="rgba(16, 185, 129, 0.16)"
                  strokeWidth="12"
                />
                <motion.circle
                  cx="90"
                  cy="90"
                  r="57"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 57}
                  initial={{ strokeDashoffset: 2 * Math.PI * 57 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 57 * (1 - spendDisciplinePct) }}
                  transition={{ duration: 0.9, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
                />

                {/* Inner Ring: Funded Accounts */}
                <circle
                  cx="90"
                  cy="90"
                  r="40"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.18)"
                  strokeWidth="12"
                />
                <motion.circle
                  cx="90"
                  cy="90"
                  r="40"
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="12"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 40}
                  initial={{ strokeDashoffset: 2 * Math.PI * 40 }}
                  animate={{ strokeDashoffset: 2 * Math.PI * 40 * (1 - fundedPct) }}
                  transition={{ duration: 0.9, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                />
              </svg>
              <div className="absolute text-center">
                <span className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                  {Math.round(payoutPct * 100)}%
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">goal</p>
              </div>
            </div>

            <div className="flex-1 w-full space-y-4">
              <div>
                <p className="text-xs font-medium text-pink-600 dark:text-pink-400">
                  Payout Target
                </p>
                <p className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                  {formatCompactMoney(metrics.payouts30, profile.currency)}
                  <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                    {' '}
                    / {formatCompactMoney(profile.monthlyPayoutGoal, profile.currency)}
                  </span>
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                  Monthly Spend Cap
                </p>
                <p className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                  {formatCompactMoney(metrics.spends30, profile.currency)}
                  <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                    {' '}
                    / {formatCompactMoney(profile.monthlySpendCap, profile.currency)}
                  </span>
                </p>
              </div>

              <div>
                <p className="text-xs font-medium text-accent">Funded Ratio</p>
                <p className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                  {metrics.activeFundedCount}
                  <span className="text-sm font-normal text-slate-500 dark:text-slate-400">
                    {' '}
                    / {metrics.nonBreachedCount} active accounts
                  </span>
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Card 2: Up Next Payout Windows */}
        <section className="glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">Up Next</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Upcoming payout eligibility windows
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="text-xs font-medium text-accent hover:underline cursor-pointer whitespace-nowrap"
            >
              Accounts
            </button>
          </div>

          {nextWindow ? (
            <div className="rounded-2xl bg-slate-900/5 dark:bg-white/[0.06] border border-slate-900/8 dark:border-white/10 p-4 flex items-center justify-between gap-4">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold text-accent">
                  {nextWindow.days === 0
                    ? 'Eligible today'
                    : nextWindow.days && nextWindow.days > 0
                    ? `In ${nextWindow.days} days · ${nextWindow.account.payoutWindowDate}`
                    : `Window open · ${nextWindow.account.payoutWindowDate}`}
                </p>
                <h3 className="text-base font-bold text-slate-950 dark:text-white truncate">
                  {nextWindow.account.name}
                </h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 font-mono-num">
                  Balance {formatMoney(nextWindow.account.currentBalance, profile.currency)} ·{' '}
                  {nextWindow.account.profitSplitPct}% split
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenNewEntry('payout', nextWindow.account.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent text-white text-xs font-semibold transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                Log Payout
              </button>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/12 p-5 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                No upcoming payout windows set
              </p>
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="text-xs font-semibold text-accent hover:underline cursor-pointer"
              >
                Add a payout date to an account
              </button>
            </div>
          )}

          <div className="divide-y divide-slate-900/7 dark:divide-white/7">
            {upcomingAccounts.slice(1, 4).map(({ account, days }) => {
              const pnl = account.currentBalance - account.accountSize;
              return (
                <button
                  key={account.id}
                  type="button"
                  onClick={() => onSelectAccount(account)}
                  className="w-full py-3 flex items-center justify-between gap-3 text-left hover:opacity-80 transition-opacity cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: ACCOUNT_TAG_COLORS[account.accentTag] }}
                    />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {account.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {account.firm} · {formatMoney(pnl, profile.currency, true)} open P&L
                      </p>
                    </div>
                  </div>
                  <span className="font-mono-num text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
                    {days !== null && days > 0 ? `In ${days}d` : account.payoutWindowDate}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Card 3: Recent Spends & Payouts Checklist */}
        <section className="glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-4 lg:col-span-2">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                Recent Spends & Payouts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Click the check circle to settle pending entries
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('ledger')}
              className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:underline cursor-pointer whitespace-nowrap"
            >
              All entries
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentEntries.length === 0 ? (
            <div className="py-10 text-center space-y-2.5">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No spends or payouts logged yet.
              </p>
              <button
                type="button"
                onClick={() => onOpenNewEntry('spend')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Log First Entry
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-900/7 dark:divide-white/7">
              {recentEntries.map((entry) => {
                const isDone = entry.status === 'completed';
                const isPayout = entry.type === 'payout';
                return (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => onToggleEntryStatus(entry)}
                        aria-label={isDone ? 'Mark as pending' : 'Mark as completed'}
                        className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all shrink-0 cursor-pointer ${
                          isDone
                            ? 'bg-accent border-transparent text-white'
                            : 'border-slate-400 dark:border-slate-500 hover:border-accent text-transparent'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium truncate ${
                            isDone
                              ? 'text-slate-900 dark:text-slate-100'
                              : 'text-slate-950 dark:text-white'
                          }`}
                        >
                          {entry.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {entry.accountName} · {entry.category} · {entry.entryDate}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <p
                        className={`font-mono-num text-sm font-semibold ${
                          isPayout
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {isPayout ? '+' : '-'}
                        {formatMoney(entry.amount, profile.currency)}
                      </p>
                      {!isDone && (
                        <span className="text-[11px] font-medium text-amber-600 dark:text-amber-400">
                          Pending
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Bottom Full-Width Monthly Cashflow Bars */}
      <section className="glass-panel rounded-[24px] p-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-6">
          <div>
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">
              6-Month Cashflow
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Payouts withdrawn versus prop & platform spends
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs text-slate-600 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-accent" />
              Payouts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-slate-400/50 dark:bg-white/20" />
              Spends
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-3 sm:gap-5 items-end h-40">
          {monthlyBars.months.map((m) => {
            const pHeight = Math.max(6, Math.round((m.payouts / monthlyBars.maxMag) * 100));
            const sHeight = Math.max(6, Math.round((m.spends / monthlyBars.maxMag) * 100));
            return (
              <div key={m.key} className="flex flex-col items-center gap-2 h-full justify-end group">
                <div className="w-full flex items-end justify-center gap-1.5 h-28">
                  <div
                    title={`Payouts: ${formatMoney(m.payouts, profile.currency)}`}
                    className="w-full max-w-[34px] rounded-xl bg-accent/85 group-hover:bg-accent transition-all duration-300"
                    style={{ height: `${m.payouts > 0 ? pHeight : 6}%` }}
                  />
                  <div
                    title={`Spends: ${formatMoney(m.spends, profile.currency)}`}
                    className="w-full max-w-[20px] rounded-xl bg-slate-900/14 dark:bg-white/16 group-hover:bg-rose-500/70 transition-all duration-300"
                    style={{ height: `${m.spends > 0 ? sHeight : 6}%` }}
                  />
                </div>
                <div className="text-center">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    {m.label}
                  </p>
                  <p
                    className={`font-mono-num text-[11px] ${
                      m.net >= 0
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {m.net === 0 ? '—' : formatCompactMoney(m.net, profile.currency)}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
