import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  ACCOUNT_TAG_COLORS,
  formatCompactMoney,
  formatMoney,
  type CashflowEntry,
  type CurrencyCode,
  type EntryType,
  type TradingAccount,
} from '../types/trading';
import { CashflowCalendarHeatmap } from './CashflowCalendarHeatmap';

interface InsightsViewProps {
  accounts: TradingAccount[];
  entries: CashflowEntry[];
  currency: CurrencyCode;
  onExportCsv: () => void;
  onEditEntry?: (entry: CashflowEntry) => void;
  onToggleStatus?: (entry: CashflowEntry) => void;
  onAddEntryForDate?: (type: EntryType, dateStr: string) => void;
}

type RangeKey = '30D' | '90D' | '1Y' | 'ALL';

const DONUT_PALETTE = [
  '#3b82f6',
  '#10b981',
  '#8b5cf6',
  '#ec4899',
  '#f97316',
  '#14b8a6',
  '#f59e0b',
];

export const InsightsView: React.FC<InsightsViewProps> = ({
  accounts,
  entries,
  currency,
  onExportCsv,
  onEditEntry,
  onToggleStatus,
  onAddEntryForDate,
}) => {
  const [range, setRange] = useState<RangeKey>('90D');
  const [donutMode, setDonutMode] = useState<'payouts' | 'spends'>('payouts');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const filteredEntries = useMemo(() => {
    if (range === 'ALL') return entries;
    const days = range === '30D' ? 30 : range === '90D' ? 90 : 365;
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return entries.filter((e) => {
      const dt = new Date(`${e.entryDate}T00:00:00`);
      return !Number.isNaN(dt.getTime()) && dt >= cutoff;
    });
  }, [entries, range]);

  const kpis = useMemo(() => {
    let payouts = 0;
    let spends = 0;
    let payoutCount = 0;
    for (const e of filteredEntries) {
      if (e.type === 'payout') {
        payouts += e.amount;
        payoutCount += 1;
      } else {
        spends += e.amount;
      }
    }
    const net = payouts - spends;
    const roi = spends > 0 ? Math.round((net / spends) * 100) : 0;
    const avgPayout = payoutCount > 0 ? payouts / payoutCount : 0;
    return { payouts, spends, net, roi, avgPayout, payoutCount };
  }, [filteredEntries]);

  // Cumulative net cashflow points sorted chronologically
  const curve = useMemo(() => {
    const sorted = [...filteredEntries].sort((a, b) => a.entryDate.localeCompare(b.entryDate));
    const grouped = new Map<string, number>();
    for (const e of sorted) {
      const delta = e.type === 'payout' ? e.amount : -e.amount;
      grouped.set(e.entryDate, (grouped.get(e.entryDate) ?? 0) + delta);
    }
    let running = 0;
    const pts: { date: string; delta: number; cumulative: number }[] = [];
    for (const [date, delta] of grouped.entries()) {
      running += delta;
      pts.push({ date, delta, cumulative: running });
    }
    return pts;
  }, [filteredEntries]);

  // Donut breakdown (by Firm for payouts, by Category for spends)
  const donutData = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of filteredEntries) {
      if (donutMode === 'payouts' && e.type !== 'payout') continue;
      if (donutMode === 'spends' && e.type !== 'spend') continue;
      const key = donutMode === 'payouts' ? e.firm : e.category;
      map.set(key, (map.get(key) ?? 0) + e.amount);
    }
    const rows = Array.from(map.entries())
      .map(([label, amount], idx) => ({
        label,
        amount,
        color: DONUT_PALETTE[idx % DONUT_PALETTE.length],
      }))
      .sort((a, b) => b.amount - a.amount);
    const total = rows.reduce((s, r) => s + r.amount, 0);
    return { rows, total };
  }, [filteredEntries, donutMode]);

  // Account recovery / breakeven ranking
  const accountRankings = useMemo(() => {
    const byAcc = accounts.map((acc) => {
      const linked = filteredEntries.filter((e) => e.accountId === acc.id);
      const payouts = linked.filter((e) => e.type === 'payout').reduce((s, e) => s + e.amount, 0);
      const spends = linked.filter((e) => e.type === 'spend').reduce((s, e) => s + e.amount, 0);
      const net = payouts - spends;
      const roi = spends > 0 ? Math.round((net / spends) * 100) : payouts > 0 ? 100 : 0;
      return { account: acc, payouts, spends, net, roi };
    });
    const withActivity = byAcc.filter((a) => a.payouts > 0 || a.spends > 0);
    const profitable = withActivity.filter((a) => a.net >= 0).length;
    const recoveryPct =
      withActivity.length > 0 ? Math.round((profitable / withActivity.length) * 100) : 0;
    const top = [...withActivity].sort((a, b) => b.net - a.net).slice(0, 4);
    return { recoveryPct, profitable, totalActive: withActivity.length, top };
  }, [accounts, filteredEntries]);

  // SVG Chart Geometry
  const chartW = 760;
  const chartH = 210;
  const padX = 28;
  const padY = 22;

  const svgPoints = useMemo(() => {
    if (curve.length === 0) return { coords: [], linePath: '', areaPath: '', zeroY: chartH - padY };
    const values = curve.map((p) => p.cumulative);
    const minV = Math.min(0, ...values);
    const maxV = Math.max(100, ...values);
    const span = Math.max(1, maxV - minV);

    const coords = curve.map((p, i) => {
      const x =
        curve.length === 1
          ? chartW / 2
          : padX + (i / (curve.length - 1)) * (chartW - padX * 2);
      const y = chartH - padY - ((p.cumulative - minV) / span) * (chartH - padY * 2);
      return { ...p, x, y };
    });

    const linePath = coords
      .map((c, idx) => `${idx === 0 ? 'M' : 'L'} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      coords.length > 1
        ? `${linePath} L ${coords[coords.length - 1].x.toFixed(1)} ${(chartH - padY).toFixed(1)} L ${coords[0].x.toFixed(1)} ${(chartH - padY).toFixed(1)} Z`
        : '';
    const zeroY = chartH - padY - ((0 - minV) / span) * (chartH - padY * 2);
    return { coords, linePath, areaPath, zeroY };
  }, [curve]);

  // Donut SVG segments
  const donutR = 54;
  const donutC = 2 * Math.PI * donutR;
  let runningFrac = 0;

  const activeHoverPoint =
    hoveredIdx !== null && svgPoints.coords[hoveredIdx]
      ? svgPoints.coords[hoveredIdx]
      : svgPoints.coords[svgPoints.coords.length - 1] ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
            Insights
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
            Cashflow efficiency, firm attribution, and payout recovery across your accounts
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center p-1 rounded-xl glass-panel gap-0.5">
            {(['30D', '90D', '1Y', 'ALL'] as RangeKey[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  range === r
                    ? 'bg-accent text-white'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl glass-panel text-xs font-semibold text-slate-800 dark:text-slate-200 hover:bg-white/90 dark:hover:bg-white/10 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Export CSV
          </button>
        </div>
      </header>

      {/* Top KPI Row */}
      <div className="flex flex-wrap items-baseline gap-x-10 gap-y-4">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Net Cashflow</p>
          <p
            className={`font-mono-num text-2xl sm:text-[26px] font-bold mt-0.5 ${
              kpis.net >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-rose-600 dark:text-rose-400'
            }`}
          >
            {formatMoney(kpis.net, currency, true)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Return on Fees (ROI)</p>
          <p className="font-mono-num text-2xl sm:text-[26px] font-bold text-slate-950 dark:text-white mt-0.5">
            {kpis.roi >= 0 ? `+${kpis.roi}%` : `${kpis.roi}%`}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Payouts</p>
          <p className="font-mono-num text-2xl sm:text-[26px] font-bold text-slate-950 dark:text-white mt-0.5">
            {formatMoney(kpis.payouts, currency)}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">Avg Payout</p>
          <p className="font-mono-num text-2xl sm:text-[26px] font-bold text-slate-950 dark:text-white mt-0.5">
            {kpis.payoutCount > 0 ? formatMoney(kpis.avgPayout, currency) : '—'}
          </p>
        </div>
      </div>

      {/* Cumulative Net Cashflow Area Chart */}
      <section className="glass-panel rounded-[24px] p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">
              Cumulative Net Cashflow
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Running balance of payouts received minus prop & platform spends
            </p>
          </div>
          {activeHoverPoint && (
            <div className="text-left sm:text-right">
              <p className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                {formatMoney(activeHoverPoint.cumulative, currency, true)}
              </p>
              <p className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                {activeHoverPoint.date} ({formatMoney(activeHoverPoint.delta, currency, true)})
              </p>
            </div>
          )}
        </div>

        {svgPoints.coords.length === 0 ? (
          <div className="h-44 flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
            No cashflow activity recorded in this period.
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-52 min-w-[420px] select-none"
              onMouseLeave={() => setHoveredIdx(null)}
            >
              <defs>
                <linearGradient id="cashflowAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.32" />
                  <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Baseline zero reference line */}
              <line
                x1={padX}
                x2={chartW - padX}
                y1={svgPoints.zeroY}
                y2={svgPoints.zeroY}
                stroke="currentColor"
                className="text-slate-900/12 dark:text-white/12"
                strokeDasharray="4 4"
              />

              {svgPoints.areaPath && (
                <path d={svgPoints.areaPath} fill="url(#cashflowAreaGrad)" />
              )}

              {svgPoints.linePath && (
                <path
                  d={svgPoints.linePath}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {svgPoints.coords.map((pt, idx) => {
                const isActive = hoveredIdx === idx;
                return (
                  <g
                    key={pt.date}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    className="cursor-pointer"
                  >
                    <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isActive ? 5.5 : 3.5}
                      fill="var(--accent)"
                      stroke="#ffffff"
                      strokeWidth={isActive ? 2 : 1.2}
                    />
                  </g>
                );
              })}
            </svg>
          </div>
        )}
      </section>

      {/* Bottom 2-Column Split: Donut Breakdown + Profitability Ranking */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 items-stretch">
        {/* Donut Chart Card */}
        <section className="glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-950 dark:text-white">
                {donutMode === 'payouts' ? 'Payouts by Firm' : 'Spends by Category'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Where your capital flows in this window
              </p>
            </div>
            <div className="inline-flex p-1 rounded-xl bg-slate-900/6 dark:bg-white/[0.06] gap-0.5">
              <button
                type="button"
                onClick={() => setDonutMode('payouts')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  donutMode === 'payouts'
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Payouts
              </button>
              <button
                type="button"
                onClick={() => setDonutMode('spends')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  donutMode === 'spends'
                    ? 'bg-white dark:bg-slate-800 text-slate-950 dark:text-white shadow-sm'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Spends
              </button>
            </div>
          </div>

          {donutData.total === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500 dark:text-slate-400">
              No {donutMode} recorded in this period.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex justify-center">
                <div className="relative w-40 h-40 flex items-center justify-center">
                  <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                    <circle
                      cx="70"
                      cy="70"
                      r={donutR}
                      fill="none"
                      stroke="currentColor"
                      className="text-slate-900/8 dark:text-white/8"
                      strokeWidth="16"
                    />
                    {donutData.rows.map((seg) => {
                      const frac = seg.amount / donutData.total;
                      const dash = frac * donutC;
                      const offset = -runningFrac * donutC;
                      runningFrac += frac;
                      return (
                        <circle
                          key={seg.label}
                          cx="70"
                          cy="70"
                          r={donutR}
                          fill="none"
                          stroke={seg.color}
                          strokeWidth="16"
                          strokeDasharray={`${Math.max(2, dash - 2)} ${donutC}`}
                          strokeDashoffset={offset}
                        />
                      );
                    })}
                  </svg>
                  <div className="absolute text-center">
                    <p className="font-mono-num text-lg font-bold text-slate-950 dark:text-white">
                      {formatCompactMoney(donutData.total, currency)}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{donutMode}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {donutData.rows.map((row) => {
                  const pct = Math.round((row.amount / donutData.total) * 100);
                  return (
                    <div
                      key={row.label}
                      className="flex items-center justify-between gap-3 text-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: row.color }}
                        />
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {row.label}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 font-mono-num text-xs shrink-0">
                        <span className="font-semibold text-slate-950 dark:text-white">
                          {formatMoney(row.amount, currency)}
                        </span>
                        <span className="text-slate-500 dark:text-slate-400 w-9 text-right">
                          {pct}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>

        {/* Profitability & Recovery Rate Card */}
        <section className="glass-panel rounded-[24px] p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-base font-semibold text-slate-950 dark:text-white">
              Account Profitability
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Accounts that reached breakeven or positive cashflow
            </p>
          </div>

          <div className="flex items-baseline gap-3">
            <span className="font-mono-num text-4xl font-bold text-slate-950 dark:text-white">
              {accountRankings.recoveryPct}%
            </span>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {accountRankings.profitable} of {accountRankings.totalActive} active accounts net
              positive
            </span>
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-900/8 dark:border-white/8">
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Top Net Performers
            </p>
            {accountRankings.top.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Log spends and payouts linked to accounts to rank performance.
              </p>
            ) : (
              <div className="divide-y divide-slate-900/6 dark:divide-white/6">
                {accountRankings.top.map(({ account, net, roi }) => (
                  <div
                    key={account.id}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: ACCOUNT_TAG_COLORS[account.accentTag] }}
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {account.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {account.firm} · {formatCompactMoney(account.accountSize, currency)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right font-mono-num shrink-0">
                      <p
                        className={`text-sm font-bold ${
                          net >= 0
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : 'text-rose-600 dark:text-rose-400'
                        }`}
                      >
                        {formatMoney(net, currency, true)}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {roi >= 0 ? `+${roi}%` : `${roi}%`} ROI
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Monthly Cashflow Calendar Heatmap */}
      <CashflowCalendarHeatmap
        entries={entries}
        currency={currency}
        onEditEntry={onEditEntry}
        onToggleStatus={onToggleStatus}
        onAddEntryForDate={onAddEntryForDate}
      />
    </div>
  );
};
