import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Copy,
  Eye,
  EyeOff,
  Kanban,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Sparkles,
} from 'lucide-react';
import {
  ACCOUNT_TAG_COLORS,
  formatCompactMoney,
  formatMoney,
  type AccountStage,
  type CashflowEntry,
  type CurrencyCode,
  type TradingAccount,
} from '../types/trading';

interface AccountsViewProps {
  accounts: TradingAccount[];
  entries: CashflowEntry[];
  currency: CurrencyCode;
  onAddAccount: () => void;
  onEditAccount: (acc: TradingAccount) => void;
  onInspectAccount: (acc: TradingAccount) => void;
  onChangeStage: (acc: TradingAccount, nextStage: AccountStage) => void;
  onToggleShowcase: (acc: TradingAccount) => void;
  onQuickLogEntry: (type: 'spend' | 'payout', accountId: string) => void;
  onCopySummary: (text: string) => void;
}

const STAGE_LABEL: Record<AccountStage, string> = {
  evaluation: 'Evaluation',
  funded: 'Funded',
  live: 'Live Personal',
  breached: 'Breached',
};

const STAGE_TEXT_COLOR: Record<AccountStage, string> = {
  evaluation: 'text-amber-600 dark:text-amber-400',
  funded: 'text-emerald-600 dark:text-emerald-400',
  live: 'text-sky-600 dark:text-sky-400',
  breached: 'text-rose-600 dark:text-rose-400',
};

export const AccountsView: React.FC<AccountsViewProps> = ({
  accounts,
  entries,
  currency,
  onAddAccount,
  onEditAccount,
  onInspectAccount,
  onChangeStage,
  onToggleShowcase,
  onQuickLogEntry,
  onCopySummary,
}) => {
  const [viewMode, setViewMode] = useState<'showcase' | 'board' | 'list'>('showcase');
  const [stageFilter, setStageFilter] = useState<'all' | AccountStage>('all');
  const [showcaseOnly, setShowcaseOnly] = useState(false);
  const [search, setSearch] = useState('');
  const [draggedAccountId, setDraggedAccountId] = useState<string | null>(null);

  const accountStats = useMemo(() => {
    const map = new Map<
      string,
      { spends: number; payouts: number; net: number; roi: number | null; count: number }
    >();
    for (const acc of accounts) {
      map.set(acc.id, { spends: 0, payouts: 0, net: 0, roi: null, count: 0 });
    }
    for (const e of entries) {
      const stat = map.get(e.accountId);
      if (!stat) continue;
      stat.count += 1;
      if (e.type === 'payout') stat.payouts += e.amount;
      else stat.spends += e.amount;
    }
    for (const [, stat] of map) {
      stat.net = stat.payouts - stat.spends;
      stat.roi = stat.spends > 0 ? Math.round(((stat.payouts - stat.spends) / stat.spends) * 100) : null;
    }
    return map;
  }, [accounts, entries]);

  const portfolioSummary = useMemo(() => {
    let activeCapital = 0;
    let fundedCount = 0;
    let evalCount = 0;
    let totalPayouts = 0;
    let totalSpends = 0;

    for (const acc of accounts) {
      if (acc.stage === 'funded' || acc.stage === 'live') {
        activeCapital += acc.accountSize;
        fundedCount += 1;
      } else if (acc.stage === 'evaluation') {
        evalCount += 1;
      }
    }
    for (const e of entries) {
      if (e.type === 'payout') totalPayouts += e.amount;
      else totalSpends += e.amount;
    }
    const net = totalPayouts - totalSpends;
    const roi = totalSpends > 0 ? Math.round((net / totalSpends) * 100) : 0;

    return { activeCapital, fundedCount, evalCount, totalPayouts, totalSpends, net, roi };
  }, [accounts, entries]);

  const filtered = useMemo(() => {
    return accounts.filter((a) => {
      if (showcaseOnly && !a.showInShowcase) return false;
      if (stageFilter !== 'all' && a.stage !== stageFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !a.name.toLowerCase().includes(q) &&
          !a.firm.toLowerCase().includes(q) &&
          !a.notes.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [accounts, showcaseOnly, stageFilter, search]);

  const handleCopyShowcase = () => {
    const shown = accounts.filter((a) => a.showInShowcase && a.stage !== 'breached');
    const lines = [
      `Ledger Pro Trading Account Showcase`,
      `Active Capital: ${formatMoney(portfolioSummary.activeCapital, currency)} (${portfolioSummary.fundedCount} Funded/Live)`,
      `Total Payouts: ${formatMoney(portfolioSummary.totalPayouts, currency)} | Total Spends: ${formatMoney(portfolioSummary.totalSpends, currency)} | Net: ${formatMoney(portfolioSummary.net, currency, true)} (${portfolioSummary.roi}% ROI)`,
      '',
      ...shown.map((a) => {
        const st = accountStats.get(a.id);
        const pnl = a.currentBalance - a.accountSize;
        return `• ${a.name} (${a.firm} · ${STAGE_LABEL[a.stage]}) — ${formatCompactMoney(a.accountSize, currency)} | Equity ${formatMoney(a.currentBalance, currency)} (${formatMoney(pnl, currency, true)}) | Payouts ${formatMoney(st?.payouts ?? 0, currency)}`;
      }),
    ];
    onCopySummary(lines.join('\n'));
  };

  const boardColumns: { id: AccountStage | 'funded_live'; title: string; targetStage: AccountStage; items: TradingAccount[] }[] = [
    {
      id: 'evaluation',
      title: 'In Evaluation',
      targetStage: 'evaluation',
      items: filtered.filter((a) => a.stage === 'evaluation'),
    },
    {
      id: 'funded_live',
      title: 'Funded & Live',
      targetStage: 'funded',
      items: filtered.filter((a) => a.stage === 'funded' || a.stage === 'live'),
    },
    {
      id: 'breached',
      title: 'Archived / Breached',
      targetStage: 'breached',
      items: filtered.filter((a) => a.stage === 'breached'),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            Accounts Showcase
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {accounts.length} total accounts · {portfolioSummary.fundedCount} funded & live ·{' '}
            {formatCompactMoney(portfolioSummary.activeCapital, currency)} active allocation
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Segmented View Toggle */}
          <div className="inline-flex items-center p-1 rounded-xl glass-panel gap-1">
            {(
              [
                { id: 'showcase', label: 'Showcase', icon: LayoutGrid },
                { id: 'board', label: 'Board', icon: Kanban },
                { id: 'list', label: 'List', icon: List },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = viewMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewMode(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleCopyShowcase}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-panel text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Copy className="w-3.5 h-3.5" />
            Copy Showcase
          </button>

          <button
            type="button"
            onClick={onAddAccount}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold shadow-sm transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Add Account
          </button>
        </div>
      </header>

      {/* Portfolio KPI Strip */}
      <div className="flex flex-wrap items-baseline gap-x-10 gap-y-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Funded Allocation</p>
          <p className="font-mono-num text-2xl font-bold text-slate-950 dark:text-white mt-0.5">
            {formatCompactMoney(portfolioSummary.activeCapital, currency)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Funded / Live</p>
          <p className="font-mono-num text-2xl font-bold text-slate-950 dark:text-white mt-0.5">
            {portfolioSummary.fundedCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">In Evaluation</p>
          <p className="font-mono-num text-2xl font-bold text-slate-950 dark:text-white mt-0.5">
            {portfolioSummary.evalCount}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Lifetime Payouts</p>
          <p className="font-mono-num text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatMoney(portfolioSummary.totalPayouts, currency)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Portfolio ROI</p>
          <p className="font-mono-num text-2xl font-bold text-accent mt-0.5">
            {portfolioSummary.roi >= 0 ? `+${portfolioSummary.roi}%` : `${portfolioSummary.roi}%`}
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center p-1 rounded-xl glass-panel gap-0.5">
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'funded', label: 'Funded' },
                { id: 'live', label: 'Live' },
                { id: 'evaluation', label: 'Evaluation' },
                { id: 'breached', label: 'Breached' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setStageFilter(opt.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  stageFilter === opt.id
                    ? 'bg-accent text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowcaseOnly((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
              showcaseOnly
                ? 'bg-accent-soft border-accent text-accent'
                : 'glass-panel text-slate-600 dark:text-slate-300'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Showcase Only
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by firm or account..."
            className="w-full pl-9 pr-3 py-2 rounded-xl glass-panel text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
          />
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="glass-panel rounded-[24px] p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No trading accounts match these filters
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Add your prop firm evaluations, funded accounts, or personal brokerage accounts to track
            ROI and showcase your allocation.
          </p>
          <button
            type="button"
            onClick={onAddAccount}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-accent text-white text-xs font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Add Trading Account
          </button>
        </div>
      ) : viewMode === 'showcase' ? (
        /* SHOWCASE GALLERY VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((acc) => {
            const stat = accountStats.get(acc.id) ?? {
              spends: 0,
              payouts: 0,
              net: 0,
              roi: null,
              count: 0,
            };
            const pnl = acc.currentBalance - acc.accountSize;
            const pnlPct = acc.accountSize > 0 ? (pnl / acc.accountSize) * 100 : 0;
            const targetProgress =
              acc.profitTarget > 0
                ? Math.max(0, Math.min(100, Math.round((Math.max(0, pnl) / acc.profitTarget) * 100)))
                : 0;
            const tagColor = ACCOUNT_TAG_COLORS[acc.accentTag];

            return (
              <article
                key={acc.id}
                className="glass-panel rounded-[24px] p-5 flex flex-col justify-between gap-5 transition-transform duration-200 hover:-translate-y-0.5"
              >
                {/* Top Identity Row */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: tagColor }}
                      />
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                        {acc.firm}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${STAGE_TEXT_COLOR[acc.stage]}`}>
                        {STAGE_LABEL[acc.stage]}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-950 dark:text-white mt-1 truncate">
                      {acc.name}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleShowcase(acc)}
                      title={acc.showInShowcase ? 'Visible in showcase' : 'Hidden from showcase'}
                      aria-label={acc.showInShowcase ? 'Hide from showcase' : 'Show in showcase'}
                      className={`p-2 rounded-xl transition-colors cursor-pointer ${
                        acc.showInShowcase
                          ? 'text-accent hover:bg-accent-soft'
                          : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-200'
                      }`}
                    >
                      {acc.showInShowcase ? (
                        <Eye className="w-4 h-4" />
                      ) : (
                        <EyeOff className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditAccount(acc)}
                      aria-label={`Edit ${acc.name}`}
                      className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/6 dark:hover:bg-white/8 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Capital & Live Equity */}
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-slate-400">Current Equity</p>
                      <p className="font-mono-num text-2xl font-bold text-slate-950 dark:text-white mt-0.5">
                        {formatMoney(acc.currentBalance, currency)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatCompactMoney(acc.accountSize, currency)} Size
                      </p>
                      <p
                        className={`font-mono-num text-sm font-semibold mt-0.5 ${
                          pnl >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatMoney(pnl, currency, true)} ({pnlPct >= 0 ? '+' : ''}
                        {pnlPct.toFixed(1)}%)
                      </p>
                    </div>
                  </div>

                  {/* Target / Buffer Progress */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>
                        {acc.stage === 'evaluation' ? 'Target progress' : 'Buffer vs target'}
                      </span>
                      <span className="font-mono-num font-medium text-slate-700 dark:text-slate-300">
                        {targetProgress}% of {formatCompactMoney(acc.profitTarget, currency)}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-900/8 dark:bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${targetProgress}%`,
                          backgroundColor: tagColor,
                        }}
                      />
                    </div>
                  </div>
                </div>

                {/* Linked Spends / Payouts / ROI */}
                <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-900/8 dark:border-white/8">
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Payouts</p>
                    <p className="font-mono-num text-sm font-semibold text-emerald-600 dark:text-emerald-400 mt-0.5">
                      {formatCompactMoney(stat.payouts, currency)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Spends</p>
                    <p className="font-mono-num text-sm font-semibold text-rose-600 dark:text-rose-400 mt-0.5">
                      {formatCompactMoney(stat.spends, currency)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">Account ROI</p>
                    <p
                      className={`font-mono-num text-sm font-semibold mt-0.5 ${
                        stat.roi === null
                          ? 'text-slate-500'
                          : stat.roi >= 0
                          ? 'text-slate-950 dark:text-white'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {stat.roi === null ? '—' : `${stat.roi >= 0 ? '+' : ''}${stat.roi}%`}
                    </p>
                  </div>
                </div>

                {/* Action Footer */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onQuickLogEntry('payout', acc.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-emerald-500/12 hover:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      + Payout
                    </button>
                    <button
                      type="button"
                      onClick={() => onQuickLogEntry('spend', acc.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900/6 dark:bg-white/8 hover:bg-slate-900/12 dark:hover:bg-white/14 text-slate-700 dark:text-slate-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                    >
                      + Spend
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => onInspectAccount(acc)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-accent hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Showcase Card
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      ) : viewMode === 'board' ? (
        /* KANBAN BOARD VIEW (Drag & Drop or One-Click Stage Advance) */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {boardColumns.map((col) => (
            <div
              key={col.id}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => {
                if (!draggedAccountId) return;
                const found = accounts.find((a) => a.id === draggedAccountId);
                if (found && found.stage !== col.targetStage) {
                  onChangeStage(found, col.targetStage);
                }
                setDraggedAccountId(null);
              }}
              className="glass-panel rounded-[24px] p-4 space-y-3 min-h-[340px]"
            >
              <div className="flex items-center justify-between px-1 pb-1">
                <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
                  {col.title}
                </h2>
                <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                  {col.items.length}
                </span>
              </div>

              <div className="space-y-3">
                {col.items.map((acc) => {
                  const stat = accountStats.get(acc.id);
                  const pnl = acc.currentBalance - acc.accountSize;
                  return (
                    <div
                      key={acc.id}
                      draggable
                      onDragStart={() => setDraggedAccountId(acc.id)}
                      onDragEnd={() => setDraggedAccountId(null)}
                      onClick={() => onInspectAccount(acc)}
                      className="rounded-2xl p-4 bg-white/70 dark:bg-white/[0.045] border border-slate-900/7 dark:border-white/8 hover:border-slate-900/18 dark:hover:border-white/20 transition-all cursor-grab active:cursor-grabbing space-y-2.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-700 dark:text-slate-300">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: ACCOUNT_TAG_COLORS[acc.accentTag] }}
                          />
                          {acc.firm}
                        </span>
                        <span className="font-mono-num">
                          {formatCompactMoney(acc.accountSize, currency)}
                        </span>
                      </div>

                      <p className="text-sm font-bold text-slate-950 dark:text-white">{acc.name}</p>

                      <div className="flex items-center justify-between text-xs font-mono-num pt-1">
                        <span
                          className={
                            pnl >= 0
                              ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                              : 'text-rose-600 dark:text-rose-400 font-semibold'
                          }
                        >
                          {formatMoney(pnl, currency, true)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400">
                          Payouts: {formatCompactMoney(stat?.payouts ?? 0, currency)}
                        </span>
                      </div>

                      {acc.stage === 'evaluation' && (
                        <div className="pt-2 border-t border-slate-900/6 dark:border-white/6 flex justify-end">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onChangeStage(acc, 'funded');
                            }}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                          >
                            Promote to Funded
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
                {col.items.length === 0 && (
                  <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 py-10 text-center text-xs text-slate-400">
                    Drag an account card here
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* HIGH-DENSITY TABULAR LIST VIEW */
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-900/8 dark:border-white/8 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 px-5">Account</th>
                  <th className="py-3.5 px-4">Stage</th>
                  <th className="py-3.5 px-4 text-right">Size</th>
                  <th className="py-3.5 px-4 text-right">Equity</th>
                  <th className="py-3.5 px-4 text-right">Payouts</th>
                  <th className="py-3.5 px-4 text-right">Spends</th>
                  <th className="py-3.5 px-4 text-right">ROI</th>
                  <th className="py-3.5 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6 dark:divide-white/6 text-sm">
                {filtered.map((acc) => {
                  const stat = accountStats.get(acc.id);
                  return (
                    <tr
                      key={acc.id}
                      onClick={() => onInspectAccount(acc)}
                      className="hover:bg-slate-900/[0.03] dark:hover:bg-white/[0.03] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: ACCOUNT_TAG_COLORS[acc.accentTag] }}
                          />
                          <div>
                            <p className="font-semibold text-slate-950 dark:text-white">
                              {acc.name}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {acc.firm} · {acc.profitSplitPct}% split
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className={`py-3.5 px-4 text-xs font-semibold ${STAGE_TEXT_COLOR[acc.stage]}`}>
                        {STAGE_LABEL[acc.stage]}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-slate-700 dark:text-slate-300">
                        {formatCompactMoney(acc.accountSize, currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-slate-950 dark:text-white">
                        {formatMoney(acc.currentBalance, currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-emerald-600 dark:text-emerald-400">
                        {formatMoney(stat?.payouts ?? 0, currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num text-rose-600 dark:text-rose-400">
                        {formatMoney(stat?.spends ?? 0, currency)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                        {stat?.roi === null || stat?.roi === undefined
                          ? '—'
                          : `${stat.roi >= 0 ? '+' : ''}${stat.roi}%`}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onEditAccount(acc);
                          }}
                          className="text-xs font-semibold text-accent hover:underline cursor-pointer"
                        >
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
