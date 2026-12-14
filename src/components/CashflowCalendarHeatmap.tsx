import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import {
  formatCompactMoney,
  formatMoney,
  type CashflowEntry,
  type CurrencyCode,
  type EntryType,
} from '../types/trading';

interface CashflowCalendarHeatmapProps {
  entries: CashflowEntry[];
  currency: CurrencyCode;
  onEditEntry?: (entry: CashflowEntry) => void;
  onToggleStatus?: (entry: CashflowEntry) => void;
  onAddEntryForDate?: (type: EntryType, dateStr: string) => void;
}

type HeatmapMetric = 'net' | 'payout' | 'spend';

interface DayBucket {
  dateStr: string;
  dayNum: number;
  inCurrentMonth: boolean;
  payouts: number;
  spends: number;
  net: number;
  items: CashflowEntry[];
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function getIntensityLevel(magnitude: number, maxMagnitude: number): 0 | 1 | 2 | 3 | 4 {
  if (magnitude <= 0 || maxMagnitude <= 0) return 0;
  const ratio = magnitude / maxMagnitude;
  if (ratio >= 0.72) return 4;
  if (ratio >= 0.45) return 3;
  if (ratio >= 0.2) return 2;
  return 1;
}

const POSITIVE_CELL_CLASSES: Record<1 | 2 | 3 | 4, string> = {
  1: 'bg-emerald-500/12 dark:bg-emerald-500/14 border-emerald-500/20',
  2: 'bg-emerald-500/22 dark:bg-emerald-500/24 border-emerald-500/32',
  3: 'bg-emerald-500/34 dark:bg-emerald-500/36 border-emerald-500/45',
  4: 'bg-emerald-500/48 dark:bg-emerald-500/50 border-emerald-500/60',
};

const NEGATIVE_CELL_CLASSES: Record<1 | 2 | 3 | 4, string> = {
  1: 'bg-rose-500/12 dark:bg-rose-500/14 border-rose-500/20',
  2: 'bg-rose-500/22 dark:bg-rose-500/24 border-rose-500/32',
  3: 'bg-rose-500/34 dark:bg-rose-500/36 border-rose-500/45',
  4: 'bg-rose-500/48 dark:bg-rose-500/50 border-rose-500/60',
};

export const CashflowCalendarHeatmap: React.FC<CashflowCalendarHeatmapProps> = ({
  entries,
  currency,
  onEditEntry,
  onToggleStatus,
  onAddEntryForDate,
}) => {
  const todayStr = useMemo(() => new Date().toISOString().slice(0, 10), []);

  // Default to the current month (or the latest entry's month if entries exist only in another month)
  const [cursor, setCursor] = useState<{ year: number; month: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const [metric, setMetric] = useState<HeatmapMetric>('net');
  const [selectedDate, setSelectedDate] = useState<string | null>(todayStr);

  // Index entries by YYYY-MM-DD
  const entriesByDate = useMemo(() => {
    const map = new Map<string, CashflowEntry[]>();
    for (const e of entries) {
      const list = map.get(e.entryDate);
      if (list) list.push(e);
      else map.set(e.entryDate, [e]);
    }
    return map;
  }, [entries]);

  // Build calendar cells (6 rows x 7 cols = 42, or 5 rows = 35 when fits cleanly)
  const { cells, monthSummary, maxMetricVal } = useMemo(() => {
    const { year, month } = cursor;
    const firstOfMonth = new Date(year, month, 1);
    const startWeekday = firstOfMonth.getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = startWeekday + daysInMonth > 35 ? 42 : 35;

    const list: DayBucket[] = [];
    let monthPayouts = 0;
    let monthSpends = 0;
    let activeDays = 0;
    let maxVal = 0;

    for (let i = 0; i < totalCells; i += 1) {
      const cellDate = new Date(year, month, 1 - startWeekday + i);
      const y = cellDate.getFullYear();
      const m = cellDate.getMonth();
      const d = cellDate.getDate();
      const inCurrentMonth = y === year && m === month;
      const dateStr = toDateKey(y, m, d);
      const items = entriesByDate.get(dateStr) ?? [];

      let payouts = 0;
      let spends = 0;
      for (const item of items) {
        if (item.type === 'payout') payouts += item.amount;
        else spends += item.amount;
      }
      const net = payouts - spends;

      if (inCurrentMonth) {
        monthPayouts += payouts;
        monthSpends += spends;
        if (items.length > 0) activeDays += 1;

        const metricVal =
          metric === 'payout' ? payouts : metric === 'spend' ? spends : Math.abs(net);
        if (metricVal > maxVal) maxVal = metricVal;
      }

      list.push({
        dateStr,
        dayNum: d,
        inCurrentMonth,
        payouts,
        spends,
        net,
        items,
      });
    }

    return {
      cells: list,
      monthSummary: {
        payouts: monthPayouts,
        spends: monthSpends,
        net: monthPayouts - monthSpends,
        activeDays,
      },
      maxMetricVal: maxVal,
    };
  }, [cursor, entriesByDate, metric]);

  const monthLabel = useMemo(() => {
    return new Intl.DateTimeFormat('en-US', {
      month: 'long',
      year: 'numeric',
    }).format(new Date(cursor.year, cursor.month, 1));
  }, [cursor]);

  const selectedBucket = useMemo(() => {
    if (!selectedDate) return null;
    const found = cells.find((c) => c.dateStr === selectedDate);
    if (found) return found;
    const items = entriesByDate.get(selectedDate) ?? [];
    let payouts = 0;
    let spends = 0;
    for (const item of items) {
      if (item.type === 'payout') payouts += item.amount;
      else spends += item.amount;
    }
    return {
      dateStr: selectedDate,
      dayNum: Number(selectedDate.slice(8, 10)),
      inCurrentMonth: true,
      payouts,
      spends,
      net: payouts - spends,
      items,
    };
  }, [selectedDate, cells, entriesByDate]);

  const selectedDateFormatted = useMemo(() => {
    if (!selectedDate) return '';
    const dt = new Date(`${selectedDate}T00:00:00`);
    if (Number.isNaN(dt.getTime())) return selectedDate;
    return new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(dt);
  }, [selectedDate]);

  const goPrevMonth = () => {
    setCursor((prev) => {
      if (prev.month === 0) return { year: prev.year - 1, month: 11 };
      return { year: prev.year, month: prev.month - 1 };
    });
  };

  const goNextMonth = () => {
    setCursor((prev) => {
      if (prev.month === 11) return { year: prev.year + 1, month: 0 };
      return { year: prev.year, month: prev.month + 1 };
    });
  };

  const goToday = () => {
    const now = new Date();
    setCursor({ year: now.getFullYear(), month: now.getMonth() });
    setSelectedDate(todayStr);
  };

  return (
    <section className="glass-panel rounded-[24px] p-5 sm:p-6 space-y-5">
      {/* Header Row */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 className="text-lg font-bold text-slate-950 dark:text-white">{monthLabel}</h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {monthSummary.activeDays} active {monthSummary.activeDays === 1 ? 'day' : 'days'}
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs mt-1 font-mono-num">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              Payouts {formatMoney(monthSummary.payouts, currency)}
            </span>
            <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span className="text-rose-600 dark:text-rose-400 font-semibold">
              Spends {formatMoney(monthSummary.spends, currency)}
            </span>
            <span className="text-slate-400 dark:text-slate-600" aria-hidden="true">
              ·
            </span>
            <span
              className={`font-semibold ${
                monthSummary.net >= 0
                  ? 'text-slate-900 dark:text-slate-100'
                  : 'text-rose-600 dark:text-rose-400'
              }`}
            >
              Net {formatMoney(monthSummary.net, currency, true)}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Metric Mode Selector */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-900/6 dark:bg-white/[0.06] gap-0.5">
            {(
              [
                { id: 'net', label: 'Net Flow' },
                { id: 'payout', label: 'Payouts' },
                { id: 'spend', label: 'Spends' },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setMetric(m.id)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  metric === m.id
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {/* Month Controls */}
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-900/6 dark:bg-white/[0.06]">
            <button
              type="button"
              onClick={goPrevMonth}
              aria-label="Previous month"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={goToday}
              className="px-2.5 py-1 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap"
            >
              Today
            </button>
            <button
              type="button"
              onClick={goNextMonth}
              aria-label="Next month"
              className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-white/80 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Split: Calendar Grid + Selected Day Details */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
        <div className="xl:col-span-8 space-y-2.5">
          {/* Weekday Headers */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="text-center text-[11px] font-medium text-slate-500 dark:text-slate-400 pb-1"
              >
                {day}
              </div>
            ))}
          </div>

          {/* Day Heatmap Cells */}
          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {cells.map((cell) => {
              const isToday = cell.dateStr === todayStr;
              const isSelected = cell.dateStr === selectedDate;

              let displayValue = 0;
              let tone: 'positive' | 'negative' | 'neutral' = 'neutral';

              if (metric === 'payout') {
                displayValue = cell.payouts;
                tone = cell.payouts > 0 ? 'positive' : 'neutral';
              } else if (metric === 'spend') {
                displayValue = -cell.spends;
                tone = cell.spends > 0 ? 'negative' : 'neutral';
              } else {
                displayValue = cell.net;
                if (cell.items.length > 0) {
                  tone = cell.net >= 0 ? 'positive' : 'negative';
                }
              }

              const level = getIntensityLevel(Math.abs(displayValue), maxMetricVal);
              let cellToneClass =
                'bg-slate-900/[0.03] dark:bg-white/[0.03] border-slate-900/6 dark:border-white/7 hover:border-slate-900/18 dark:hover:border-white/20';

              if (cell.inCurrentMonth && level !== 0) {
                if (tone === 'positive') {
                  cellToneClass = POSITIVE_CELL_CLASSES[level];
                } else if (tone === 'negative') {
                  cellToneClass = NEGATIVE_CELL_CLASSES[level];
                }
              }

              return (
                <button
                  key={cell.dateStr}
                  type="button"
                  onClick={() => setSelectedDate(cell.dateStr)}
                  aria-label={`${cell.dateStr}: ${
                    cell.items.length > 0
                      ? `${cell.items.length} entries, net ${formatMoney(cell.net, currency, true)}`
                      : 'No activity'
                  }`}
                  className={`relative min-h-[66px] sm:min-h-[78px] p-2 rounded-2xl border text-left flex flex-col justify-between transition-all duration-150 cursor-pointer ${cellToneClass} ${
                    !cell.inCurrentMonth ? 'opacity-35' : ''
                  } ${
                    isSelected
                      ? 'ring-2 ring-[var(--accent)] ring-offset-1 ring-offset-transparent'
                      : isToday
                      ? 'ring-1 ring-[var(--accent)]'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 w-full">
                    <span
                      className={`font-mono-num text-xs font-semibold ${
                        isToday
                          ? 'text-accent'
                          : 'text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {cell.dayNum}
                    </span>
                    {cell.items.length > 0 && (
                      <span className="font-mono-num text-[10px] text-slate-600 dark:text-slate-300">
                        {cell.items.length}
                      </span>
                    )}
                  </div>

                  {cell.inCurrentMonth && cell.items.length > 0 && Math.abs(displayValue) > 0 ? (
                    <span
                      className={`font-mono-num text-[11px] sm:text-xs font-bold truncate w-full ${
                        tone === 'positive'
                          ? 'text-emerald-800 dark:text-emerald-200'
                          : 'text-rose-800 dark:text-rose-200'
                      }`}
                    >
                      {displayValue > 0 ? '+' : ''}
                      {formatCompactMoney(displayValue, currency)}
                    </span>
                  ) : (
                    <span className="text-[10px] text-transparent select-none">0</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* Intensity Scale Legend */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[11px] text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-2">
              <span>Spends</span>
              <div className="flex items-center gap-1">
                <span className="w-3.5 h-3.5 rounded bg-rose-500/48 border border-rose-500/50" />
                <span className="w-3.5 h-3.5 rounded bg-rose-500/28 border border-rose-500/35" />
                <span className="w-3.5 h-3.5 rounded bg-rose-500/14 border border-rose-500/20" />
                <span className="w-3.5 h-3.5 rounded bg-slate-900/6 dark:bg-white/6 border border-slate-900/10 dark:border-white/10" />
                <span className="w-3.5 h-3.5 rounded bg-emerald-500/14 border border-emerald-500/20" />
                <span className="w-3.5 h-3.5 rounded bg-emerald-500/28 border border-emerald-500/35" />
                <span className="w-3.5 h-3.5 rounded bg-emerald-500/48 border border-emerald-500/50" />
              </div>
              <span>Payouts</span>
            </div>
            <span>Select any day to inspect or log activity</span>
          </div>
        </div>

        {/* Right Column: Selected Day Breakdown */}
        <aside className="xl:col-span-4 rounded-2xl bg-slate-900/[0.035] dark:bg-white/[0.04] border border-slate-900/8 dark:border-white/8 p-4 sm:p-5 space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Daily Activity
              </p>
              <h3 className="text-sm font-bold text-slate-950 dark:text-white mt-0.5">
                {selectedDateFormatted || 'Select a date'}
              </h3>
            </div>
            {selectedBucket && selectedBucket.items.length > 0 && (
              <span
                className={`font-mono-num text-sm font-bold ${
                  selectedBucket.net >= 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {formatMoney(selectedBucket.net, currency, true)}
              </span>
            )}
          </div>

          {selectedBucket && (
            <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-900/8 dark:border-white/8">
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Day Payouts</p>
                <p className="font-mono-num text-sm font-bold text-emerald-600 dark:text-emerald-400 mt-0.5">
                  {formatMoney(selectedBucket.payouts, currency)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">Day Spends</p>
                <p className="font-mono-num text-sm font-bold text-rose-600 dark:text-rose-400 mt-0.5">
                  {formatMoney(selectedBucket.spends, currency)}
                </p>
              </div>
            </div>
          )}

          {selectedBucket && selectedBucket.items.length > 0 ? (
            <div className="divide-y divide-slate-900/7 dark:divide-white/7 max-h-[260px] overflow-y-auto pr-1">
              {selectedBucket.items.map((entry) => {
                const isDone = entry.status === 'completed';
                const isPayout = entry.type === 'payout';
                return (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-start justify-between gap-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      {onToggleStatus && (
                        <button
                          type="button"
                          onClick={() => onToggleStatus(entry)}
                          aria-label={isDone ? 'Mark pending' : 'Mark completed'}
                          className={`mt-0.5 w-4 h-4 rounded-full flex items-center justify-center border shrink-0 transition-colors cursor-pointer ${
                            isDone
                              ? 'bg-accent border-transparent text-white'
                              : 'border-slate-400 dark:border-slate-500 text-transparent hover:border-accent'
                          }`}
                        >
                          <Check className="w-2.5 h-2.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onEditEntry?.(entry)}
                        className={`text-left min-w-0 ${onEditEntry ? 'cursor-pointer hover:opacity-80' : ''}`}
                      >
                        <p className="text-xs font-semibold text-slate-950 dark:text-white truncate">
                          {entry.title}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                          {entry.accountName} · {entry.category}
                        </p>
                      </button>
                    </div>
                    <span
                      className={`font-mono-num text-xs font-bold shrink-0 ${
                        isPayout
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isPayout ? '+' : '-'}
                      {formatMoney(entry.amount, currency)}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-5 text-center">
              No payouts or spends logged on this date.
            </p>
          )}

          {onAddEntryForDate && selectedDate && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => onAddEntryForDate('payout', selectedDate)}
                className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-emerald-500/14 hover:bg-emerald-500/22 text-emerald-700 dark:text-emerald-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Payout
              </button>
              <button
                type="button"
                onClick={() => onAddEntryForDate('spend', selectedDate)}
                className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded-xl bg-rose-500/14 hover:bg-rose-500/22 text-rose-700 dark:text-rose-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Spend
              </button>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
};
