import React, { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  Check,
  Kanban,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ALL_CATEGORIES,
  formatMoney,
  type CashflowCategory,
  type CashflowEntry,
  type CurrencyCode,
  type EntryStatus,
  type EntryType,
  type TradingAccount,
} from '../types/trading';
import { CashflowCalendarHeatmap } from './CashflowCalendarHeatmap';

interface LedgerViewProps {
  entries: CashflowEntry[];
  accounts: TradingAccount[];
  currency: CurrencyCode;
  onAddEntry: (presetType?: EntryType, presetDate?: string) => void;
  onEditEntry: (entry: CashflowEntry) => void;
  onDeleteEntry: (entry: CashflowEntry) => void;
  onToggleStatus: (entry: CashflowEntry) => void;
  onMoveEntryStatus: (entry: CashflowEntry, nextStatus: EntryStatus) => void;
}

export const LedgerView: React.FC<LedgerViewProps> = ({
  entries,
  accounts,
  currency,
  onAddEntry,
  onEditEntry,
  onDeleteEntry,
  onToggleStatus,
  onMoveEntryStatus,
}) => {
  const [viewMode, setViewMode] = useState<'list' | 'board' | 'calendar'>('list');
  const [typeFilter, setTypeFilter] = useState<'all' | EntryType>('all');
  const [accountFilter, setAccountFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | CashflowCategory>('all');
  const [search, setSearch] = useState('');
  const [draggedId, setDraggedId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (typeFilter !== 'all' && e.type !== typeFilter) return false;
      if (accountFilter !== 'all' && e.accountId !== accountFilter) return false;
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !e.title.toLowerCase().includes(q) &&
          !e.firm.toLowerCase().includes(q) &&
          !e.accountName.toLowerCase().includes(q) &&
          !e.category.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [entries, typeFilter, accountFilter, categoryFilter, search]);

  const totals = useMemo(() => {
    let payouts = 0;
    let spends = 0;
    let pendingPayouts = 0;
    for (const e of filtered) {
      if (e.type === 'payout') {
        payouts += e.amount;
        if (e.status === 'pending') pendingPayouts += e.amount;
      } else {
        spends += e.amount;
      }
    }
    const net = payouts - spends;
    const ratio = spends > 0 ? payouts / spends : payouts > 0 ? 99 : 0;
    return { payouts, spends, net, pendingPayouts, ratio };
  }, [filtered]);

  const spendsItems = filtered.filter((e) => e.type === 'spend');
  const pendingPayoutItems = filtered.filter((e) => e.type === 'payout' && e.status === 'pending');
  const receivedPayoutItems = filtered.filter(
    (e) => e.type === 'payout' && e.status === 'completed'
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            Spends & Payouts
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            {filtered.length} ledger records · track evaluation fees, resets, subscriptions, and
            withdrawals
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-xl glass-panel gap-1">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'list'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              List
            </button>
            <button
              type="button"
              onClick={() => setViewMode('board')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'board'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <Kanban className="w-3.5 h-3.5" />
              Board
            </button>
            <button
              type="button"
              onClick={() => setViewMode('calendar')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === 'calendar'
                  ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5" />
              Calendar
            </button>
          </div>

          <button
            type="button"
            onClick={() => onAddEntry('spend')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-panel text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowDownLeft className="w-3.5 h-3.5" />
            Log Spend
          </button>

          <button
            type="button"
            onClick={() => onAddEntry('payout')}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold shadow-sm transition-transform active:scale-95 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            Log Payout
          </button>
        </div>
      </header>

      {/* Summary Strip */}
      <div className="flex flex-wrap items-baseline gap-x-10 gap-y-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Payouts</p>
          <p className="font-mono-num text-2xl font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
            {formatMoney(totals.payouts, currency)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Spends</p>
          <p className="font-mono-num text-2xl font-bold text-rose-600 dark:text-rose-400 mt-0.5">
            {formatMoney(totals.spends, currency)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Net Profit</p>
          <p
            className={`font-mono-num text-2xl font-bold mt-0.5 ${
              totals.net >= 0
                ? 'text-slate-950 dark:text-white'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(totals.net, currency, true)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Payout / Spend Ratio</p>
          <p className="font-mono-num text-2xl font-bold text-accent mt-0.5">
            {totals.spends > 0 ? `${totals.ratio.toFixed(1)}x` : '—'}
          </p>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center p-1 rounded-xl glass-panel gap-0.5">
          {(
            [
              { id: 'all', label: 'All' },
              { id: 'payout', label: 'Payouts' },
              { id: 'spend', label: 'Spends' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTypeFilter(t.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === t.id
                  ? 'bg-accent text-white'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <select
          aria-label="Filter by account"
          value={accountFilter}
          onChange={(e) => setAccountFilter(e.target.value)}
          className="px-3 py-2 rounded-xl glass-panel text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
        >
          <option value="all" className="bg-white dark:bg-slate-900">
            All accounts
          </option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id} className="bg-white dark:bg-slate-900">
              {a.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by category"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value as 'all' | CashflowCategory)}
          className="px-3 py-2 rounded-xl glass-panel text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none cursor-pointer"
        >
          <option value="all" className="bg-white dark:bg-slate-900">
            All categories
          </option>
          {ALL_CATEGORIES.map((c) => (
            <option key={c} value={c} className="bg-white dark:bg-slate-900">
              {c}
            </option>
          ))}
        </select>

        <div className="relative flex-1 min-w-[200px] sm:max-w-xs ml-auto">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, firm, category..."
            className="w-full pl-9 pr-3 py-2 rounded-xl glass-panel text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
          />
        </div>
      </div>

      {/* Main Content */}
      {viewMode === 'calendar' ? (
        <CashflowCalendarHeatmap
          entries={filtered}
          currency={currency}
          onEditEntry={onEditEntry}
          onToggleStatus={onToggleStatus}
          onAddEntryForDate={(type, dateStr) => onAddEntry(type, dateStr)}
        />
      ) : filtered.length === 0 ? (
        <div className="glass-panel rounded-[24px] p-12 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-white">
            No spends or payouts found
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Log a challenge fee, platform subscription, or profit split payout to start tracking
            real net cashflow.
          </p>
          <div className="flex items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onAddEntry('spend')}
              className="px-4 py-2 rounded-xl glass-panel text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer"
            >
              Log Spend
            </button>
            <button
              type="button"
              onClick={() => onAddEntry('payout')}
              className="px-4 py-2 rounded-xl bg-accent text-white text-xs font-semibold cursor-pointer"
            >
              Log Payout
            </button>
          </div>
        </div>
      ) : viewMode === 'list' ? (
        <div className="glass-panel rounded-[24px] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-900/8 dark:border-white/8 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3.5 pl-5 pr-2 w-10">Done</th>
                  <th className="py-3.5 px-3">Description</th>
                  <th className="py-3.5 px-4">Account</th>
                  <th className="py-3.5 px-4">Category</th>
                  <th className="py-3.5 px-4">Date</th>
                  <th className="py-3.5 px-4 text-right">Amount</th>
                  <th className="py-3.5 pl-3 pr-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/6 dark:divide-white/6 text-sm">
                {filtered.map((entry) => {
                  const isDone = entry.status === 'completed';
                  const isPayout = entry.type === 'payout';
                  return (
                    <tr
                      key={entry.id}
                      className="hover:bg-slate-900/[0.025] dark:hover:bg-white/[0.03] transition-colors"
                    >
                      <td className="py-3.5 pl-5 pr-2">
                        <button
                          type="button"
                          onClick={() => onToggleStatus(entry)}
                          aria-label={isDone ? 'Mark pending' : 'Mark completed'}
                          className={`w-5 h-5 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                            isDone
                              ? 'bg-accent border-transparent text-white'
                              : 'border-slate-400 dark:border-slate-500 hover:border-accent text-transparent'
                          }`}
                        >
                          <Check className="w-3 h-3" />
                        </button>
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold text-slate-950 dark:text-white">
                          {entry.title}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[260px]">
                          {isDone ? 'Settled' : 'Pending settlement'}
                          {entry.notes ? ` · ${entry.notes}` : ''}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                          {entry.accountName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">{entry.firm}</p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 dark:text-slate-300">
                        {entry.category}
                      </td>
                      <td className="py-3.5 px-4 font-mono-num text-xs text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {entry.entryDate}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <span
                          className={`font-mono-num text-sm font-bold ${
                            isPayout
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {isPayout ? '+' : '-'}
                          {formatMoney(entry.amount, currency)}
                        </span>
                      </td>
                      <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEditEntry(entry)}
                            aria-label={`Edit ${entry.title}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-900/6 dark:hover:bg-white/10 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry)}
                            aria-label={`Delete ${entry.title}`}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* BOARD VIEW (Spends | Pending Payouts | Payouts Received) */
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-start">
          {/* Column 1: Spends */}
          <div className="glass-panel rounded-[24px] p-4 space-y-3 min-h-[340px]">
            <div className="flex items-center justify-between px-1 pb-1">
              <div className="flex items-center gap-2">
                <ArrowDownLeft className="w-4 h-4 text-rose-500" />
                <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
                  Spends Logged
                </h2>
              </div>
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                {spendsItems.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {spendsItems.map((entry) => (
                <div
                  key={entry.id}
                  onClick={() => onEditEntry(entry)}
                  className="rounded-2xl p-4 bg-white/70 dark:bg-white/[0.045] border border-slate-900/7 dark:border-white/8 hover:border-slate-900/18 dark:hover:border-white/20 transition-all cursor-pointer space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{entry.firm} · {entry.category}</span>
                    <span className="font-mono-num">{entry.entryDate}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">
                    {entry.title}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
                      {entry.accountName}
                    </span>
                    <span className="font-mono-num text-sm font-bold text-rose-600 dark:text-rose-400">
                      -{formatMoney(entry.amount, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Column 2: Pending Payouts */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (!draggedId) return;
              const target = entries.find((e) => e.id === draggedId);
              if (target && target.type === 'payout' && target.status !== 'pending') {
                onMoveEntryStatus(target, 'pending');
              }
              setDraggedId(null);
            }}
            className="glass-panel rounded-[24px] p-4 space-y-3 min-h-[340px]"
          >
            <div className="flex items-center justify-between px-1 pb-1">
              <div className="flex items-center gap-2">
                <ArrowUpRight className="w-4 h-4 text-amber-500" />
                <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
                  Pending Payouts
                </h2>
              </div>
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                {pendingPayoutItems.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {pendingPayoutItems.map((entry) => (
                <div
                  key={entry.id}
                  draggable
                  onDragStart={() => setDraggedId(entry.id)}
                  onDragEnd={() => setDraggedId(null)}
                  onClick={() => onEditEntry(entry)}
                  className="rounded-2xl p-4 bg-white/70 dark:bg-white/[0.045] border border-slate-900/7 dark:border-white/8 hover:border-slate-900/18 dark:hover:border-white/20 transition-all cursor-grab active:cursor-grabbing space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{entry.firm}</span>
                    <span className="font-mono-num">{entry.entryDate}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">
                    {entry.title}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMoveEntryStatus(entry, 'completed');
                      }}
                      className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                    >
                      Mark Received
                    </button>
                    <span className="font-mono-num text-sm font-bold text-amber-600 dark:text-amber-400">
                      +{formatMoney(entry.amount, currency)}
                    </span>
                  </div>
                </div>
              ))}
              {pendingPayoutItems.length === 0 && (
                <div className="rounded-2xl border border-dashed border-slate-300 dark:border-white/10 py-10 text-center text-xs text-slate-400">
                  No pending payouts
                </div>
              )}
            </div>
          </div>

          {/* Column 3: Payouts Received */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (!draggedId) return;
              const target = entries.find((e) => e.id === draggedId);
              if (target && target.type === 'payout' && target.status !== 'completed') {
                onMoveEntryStatus(target, 'completed');
              }
              setDraggedId(null);
            }}
            className="glass-panel rounded-[24px] p-4 space-y-3 min-h-[340px]"
          >
            <div className="flex items-center justify-between px-1 pb-1">
              <div className="flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500" />
                <h2 className="text-sm font-semibold text-slate-950 dark:text-white">
                  Payouts Received
                </h2>
              </div>
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                {receivedPayoutItems.length}
              </span>
            </div>
            <div className="space-y-2.5">
              {receivedPayoutItems.map((entry) => (
                <div
                  key={entry.id}
                  draggable
                  onDragStart={() => setDraggedId(entry.id)}
                  onDragEnd={() => setDraggedId(null)}
                  onClick={() => onEditEntry(entry)}
                  className="rounded-2xl p-4 bg-white/70 dark:bg-white/[0.045] border border-slate-900/7 dark:border-white/8 hover:border-slate-900/18 dark:hover:border-white/20 transition-all cursor-grab active:cursor-grabbing space-y-2"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{entry.firm}</span>
                    <span className="font-mono-num">{entry.entryDate}</span>
                  </div>
                  <p className="text-sm font-semibold text-slate-950 dark:text-white">
                    {entry.title}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500 dark:text-slate-400 truncate max-w-[150px]">
                      {entry.accountName}
                    </span>
                    <span className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400">
                      +{formatMoney(entry.amount, currency)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
