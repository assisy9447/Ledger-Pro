import React, { useEffect, useState } from 'react';
import { Copy, Eye, EyeOff, Pencil, Plus, Trash2, X } from 'lucide-react';
import {
  ACCOUNT_TAG_COLORS,
  formatCompactMoney,
  formatMoney,
  PAYOUT_CATEGORIES,
  SPEND_CATEGORIES,
  type AccountAccentTag,
  type AccountStage,
  type AccountType,
  type CashflowCategory,
  type CashflowEntry,
  type CurrencyCode,
  type EntryStatus,
  type EntryType,
  type TradingAccount,
} from '../types/trading';

/* ==================== ACCOUNT FORM MODAL ==================== */

interface AccountModalProps {
  open: boolean;
  initial?: TradingAccount | null;
  presetDraft?: Partial<Omit<TradingAccount, 'id' | 'ownerId'>> | null;
  onClose: () => void;
  onSave: (data: Omit<TradingAccount, 'id' | 'ownerId'>) => Promise<void> | void;
  onDelete?: (acc: TradingAccount) => void;
}

const ACCENT_TAGS: AccountAccentTag[] = ['blue', 'green', 'purple', 'teal', 'orange', 'pink', 'amber'];

export const AccountModal: React.FC<AccountModalProps> = ({
  open,
  initial,
  presetDraft,
  onClose,
  onSave,
  onDelete,
}) => {
  const [name, setName] = useState('');
  const [firm, setFirm] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('prop');
  const [stage, setStage] = useState<AccountStage>('evaluation');
  const [accountSize, setAccountSize] = useState('100000');
  const [currentBalance, setCurrentBalance] = useState('100000');
  const [profitTarget, setProfitTarget] = useState('8000');
  const [maxDrawdown, setMaxDrawdown] = useState('5000');
  const [profitSplitPct, setProfitSplitPct] = useState('80');
  const [payoutWindowDate, setPayoutWindowDate] = useState('');
  const [showInShowcase, setShowInShowcase] = useState(true);
  const [accentTag, setAccentTag] = useState<AccountAccentTag>('blue');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setName(initial.name);
      setFirm(initial.firm);
      setAccountType(initial.accountType);
      setStage(initial.stage);
      setAccountSize(String(initial.accountSize));
      setCurrentBalance(String(initial.currentBalance));
      setProfitTarget(String(initial.profitTarget));
      setMaxDrawdown(String(initial.maxDrawdown));
      setProfitSplitPct(String(initial.profitSplitPct));
      setPayoutWindowDate(initial.payoutWindowDate);
      setShowInShowcase(initial.showInShowcase);
      setAccentTag(initial.accentTag);
      setNotes(initial.notes);
    } else if (presetDraft) {
      const sizeVal = presetDraft.accountSize ?? 100000;
      setName(presetDraft.name ?? '');
      setFirm(presetDraft.firm ?? '');
      setAccountType(presetDraft.accountType ?? 'prop');
      setStage(presetDraft.stage ?? 'evaluation');
      setAccountSize(String(sizeVal));
      setCurrentBalance(String(presetDraft.currentBalance ?? sizeVal));
      setProfitTarget(String(presetDraft.profitTarget ?? Math.round(sizeVal * 0.08)));
      setMaxDrawdown(String(presetDraft.maxDrawdown ?? Math.round(sizeVal * 0.05)));
      setProfitSplitPct(String(presetDraft.profitSplitPct ?? 80));
      setPayoutWindowDate(presetDraft.payoutWindowDate ?? '');
      setShowInShowcase(presetDraft.showInShowcase ?? true);
      setAccentTag(presetDraft.accentTag ?? 'blue');
      setNotes(presetDraft.notes ?? '');
    } else {
      setName('');
      setFirm('');
      setAccountType('prop');
      setStage('evaluation');
      setAccountSize('100000');
      setCurrentBalance('100000');
      setProfitTarget('8000');
      setMaxDrawdown('5000');
      setProfitSplitPct('80');
      setPayoutWindowDate('');
      setShowInShowcase(true);
      setAccentTag('blue');
      setNotes('');
    }
  }, [open, initial, presetDraft]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !firm.trim()) return;
    setSaving(true);
    try {
      await onSave({
        name: name.trim(),
        firm: firm.trim(),
        accountType,
        stage,
        accountSize: Math.max(0, Number(accountSize) || 0),
        currentBalance: Math.max(0, Number(currentBalance) || 0),
        profitTarget: Math.max(0, Number(profitTarget) || 0),
        maxDrawdown: Math.max(0, Number(maxDrawdown) || 0),
        profitSplitPct: Math.min(100, Math.max(0, Number(profitSplitPct) || 80)),
        payoutWindowDate,
        showInShowcase,
        accentTag,
        notes: notes.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-[26px] bg-white dark:bg-[#14171f] border border-slate-200 dark:border-white/10 shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-950 dark:text-white">
            {initial ? 'Edit Trading Account' : 'Add Trading Account'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Account Name
              </span>
              <input
                required
                maxLength={100}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. FTMO 100K Swing"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Firm / Broker
              </span>
              <input
                required
                maxLength={60}
                value={firm}
                onChange={(e) => setFirm(e.target.value)}
                placeholder="e.g. FTMO, Topstep, IBKR"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Account Type
              </span>
              <select
                value={accountType}
                onChange={(e) => setAccountType(e.target.value as AccountType)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white focus:outline-none"
              >
                <option value="prop" className="bg-white dark:bg-slate-900">
                  Prop Firm
                </option>
                <option value="personal" className="bg-white dark:bg-slate-900">
                  Personal Brokerage
                </option>
              </select>
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Stage</span>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as AccountStage)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white focus:outline-none"
              >
                <option value="evaluation" className="bg-white dark:bg-slate-900">
                  Evaluation
                </option>
                <option value="funded" className="bg-white dark:bg-slate-900">
                  Funded
                </option>
                <option value="live" className="bg-white dark:bg-slate-900">
                  Live Personal
                </option>
                <option value="breached" className="bg-white dark:bg-slate-900">
                  Breached / Archived
                </option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Account Size
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={accountSize}
                onChange={(e) => setAccountSize(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Current Equity
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={currentBalance}
                onChange={(e) => setCurrentBalance(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
              />
            </label>
            <label className="block space-y-1.5 col-span-2 sm:col-span-1">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Profit Split %
              </span>
              <input
                type="number"
                min="0"
                max="100"
                value={profitSplitPct}
                onChange={(e) => setProfitSplitPct(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Profit Target
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={profitTarget}
                onChange={(e) => setProfitTarget(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Max Drawdown
              </span>
              <input
                type="number"
                min="0"
                step="any"
                value={maxDrawdown}
                onChange={(e) => setMaxDrawdown(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Next Payout Date
              </span>
              <input
                type="date"
                value={payoutWindowDate}
                onChange={(e) => setPayoutWindowDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400 block">
                Tag Color
              </span>
              <div className="flex items-center gap-2">
                {ACCENT_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setAccentTag(tag)}
                    aria-label={`Select ${tag} color`}
                    className={`w-6 h-6 rounded-full transition-transform cursor-pointer ${
                      accentTag === tag ? 'scale-110 ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : ''
                    }`}
                    style={{ backgroundColor: ACCOUNT_TAG_COLORS[tag] }}
                  />
                ))}
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 cursor-pointer pt-4">
              <input
                type="checkbox"
                checked={showInShowcase}
                onChange={(e) => setShowInShowcase(e.target.checked)}
                className="w-4 h-4 rounded accent-[var(--accent)]"
              />
              <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Feature in Showcase
              </span>
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
              Notes / Rules
            </span>
            <textarea
              rows={2}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Strategy notes, payout rules, consistency targets..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </label>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initial);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/8 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-accent text-white text-xs font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : initial ? 'Save Account' : 'Create Account'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ==================== ENTRY FORM MODAL (SPEND / PAYOUT) ==================== */

interface EntryModalProps {
  open: boolean;
  initial?: CashflowEntry | null;
  presetType?: EntryType;
  presetAccountId?: string;
  presetDate?: string;
  presetTitle?: string;
  presetAmount?: string;
  presetNotes?: string;
  accounts: TradingAccount[];
  onClose: () => void;
  onSave: (data: Omit<CashflowEntry, 'id' | 'ownerId'>) => Promise<void> | void;
  onDelete?: (entry: CashflowEntry) => void;
}

export const EntryModal: React.FC<EntryModalProps> = ({
  open,
  initial,
  presetType = 'payout',
  presetAccountId,
  presetDate,
  presetTitle,
  presetAmount,
  presetNotes,
  accounts,
  onClose,
  onSave,
  onDelete,
}) => {
  const [type, setType] = useState<EntryType>(presetType);
  const [accountId, setAccountId] = useState<string>('');
  const [category, setCategory] = useState<CashflowCategory>('Profit Split');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState<EntryStatus>('completed');
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (initial) {
      setType(initial.type);
      setAccountId(initial.accountId);
      setCategory(initial.category);
      setTitle(initial.title);
      setAmount(String(initial.amount));
      setStatus(initial.status);
      setEntryDate(initial.entryDate);
      setNotes(initial.notes);
    } else {
      const startType = presetType;
      setType(startType);
      setAccountId(presetAccountId || accounts[0]?.id || 'general');
      setCategory(startType === 'payout' ? 'Profit Split' : 'Challenge Fee');
      setTitle(presetTitle ?? '');
      setAmount(presetAmount ?? '');
      setStatus('completed');
      setEntryDate(presetDate || new Date().toISOString().slice(0, 10));
      setNotes(presetNotes ?? '');
    }
  }, [open, initial, presetType, presetAccountId, presetDate, presetTitle, presetAmount, presetNotes, accounts]);

  if (!open) return null;

  const categories = type === 'payout' ? PAYOUT_CATEGORIES : SPEND_CATEGORIES;

  const handleTypeSwitch = (nextType: EntryType) => {
    setType(nextType);
    const nextCats = nextType === 'payout' ? PAYOUT_CATEGORIES : SPEND_CATEGORIES;
    if (!nextCats.includes(category)) {
      setCategory(nextCats[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericAmount = Number(amount);
    if (!title.trim() || !Number.isFinite(numericAmount) || numericAmount <= 0) return;
    const matched = accounts.find((a) => a.id === accountId);

    setSaving(true);
    try {
      await onSave({
        accountId: matched ? matched.id : 'general',
        accountName: matched ? matched.name : 'General Trading',
        firm: matched ? matched.firm : 'General',
        type,
        category,
        title: title.trim(),
        amount: numericAmount,
        status,
        entryDate,
        notes: notes.trim(),
      });
      onClose();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-[26px] bg-white dark:bg-[#14171f] border border-slate-200 dark:border-white/10 shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-950 dark:text-white">
            {initial ? 'Edit Cashflow Entry' : 'Log Spend or Payout'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type Switch */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06] gap-1">
            <button
              type="button"
              onClick={() => handleTypeSwitch('payout')}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                type === 'payout'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Payout (+)
            </button>
            <button
              type="button"
              onClick={() => handleTypeSwitch('spend')}
              className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                type === 'spend'
                  ? 'bg-rose-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
              }`}
            >
              Spend (-)
            </button>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Title</span>
            <input
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={
                type === 'payout'
                  ? 'e.g. FTMO Bi-Weekly Profit Split'
                  : 'e.g. Topstep 150K Combine Fee'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
          </label>

          <div className="grid grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Amount</span>
              <input
                required
                type="number"
                min="0.01"
                step="any"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white focus:outline-none focus:ring-2 focus:ring-[var(--accent-ring)]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Date</span>
              <input
                required
                type="date"
                value={entryDate}
                onChange={(e) => setEntryDate(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 font-mono-num text-sm text-slate-950 dark:text-white"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-3.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Account
              </span>
              <select
                value={accountId}
                onChange={(e) => setAccountId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white"
              >
                {accounts.map((a) => (
                  <option key={a.id} value={a.id} className="bg-white dark:bg-slate-900">
                    {a.name}
                  </option>
                ))}
                <option value="general" className="bg-white dark:bg-slate-900">
                  General Trading
                </option>
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Category
              </span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as CashflowCategory)}
                className="w-full px-3 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white"
              >
                {categories.map((c) => (
                  <option key={c} value={c} className="bg-white dark:bg-slate-900">
                    {c}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Status</span>
            <div className="inline-flex p-1 rounded-xl bg-slate-100 dark:bg-white/[0.06] gap-1">
              <button
                type="button"
                onClick={() => setStatus('completed')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  status === 'completed'
                    ? 'bg-slate-900 dark:bg-white text-white dark:text-slate-950'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {type === 'payout' ? 'Received' : 'Paid'}
              </button>
              <button
                type="button"
                onClick={() => setStatus('pending')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  status === 'pending'
                    ? 'bg-amber-500 text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                Pending
              </button>
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Notes</span>
            <textarea
              rows={2}
              maxLength={400}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional payment method, invoice note, or coupon details..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-100/80 dark:bg-white/[0.06] border border-slate-200 dark:border-white/10 text-sm text-slate-950 dark:text-white resize-none"
            />
          </label>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-200 dark:border-white/10">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initial);
                  onClose();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete
              </button>
            ) : (
              <span />
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/8 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 rounded-xl bg-accent text-white text-xs font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {saving ? 'Saving...' : initial ? 'Save Entry' : 'Add Entry'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* ==================== ACCOUNT SHOWCASE INSPECTOR MODAL ==================== */

interface AccountInspectModalProps {
  account: TradingAccount | null;
  entries: CashflowEntry[];
  currency: CurrencyCode;
  traderName: string;
  onClose: () => void;
  onEdit: (acc: TradingAccount) => void;
  onToggleShowcase: (acc: TradingAccount) => void;
  onQuickLog: (type: EntryType, accountId: string) => void;
  onCopyText: (text: string) => void;
}

export const AccountInspectModal: React.FC<AccountInspectModalProps> = ({
  account,
  entries,
  currency,
  traderName,
  onClose,
  onEdit,
  onToggleShowcase,
  onQuickLog,
  onCopyText,
}) => {
  if (!account) return null;

  const linked = entries.filter((e) => e.accountId === account.id);
  const payouts = linked.filter((e) => e.type === 'payout').reduce((s, e) => s + e.amount, 0);
  const spends = linked.filter((e) => e.type === 'spend').reduce((s, e) => s + e.amount, 0);
  const net = payouts - spends;
  const roi = spends > 0 ? Math.round((net / spends) * 100) : null;
  const pnl = account.currentBalance - account.accountSize;
  const pnlPct = account.accountSize > 0 ? (pnl / account.accountSize) * 100 : 0;
  const tagColor = ACCOUNT_TAG_COLORS[account.accentTag];

  const handleCopyCard = () => {
    const summary = [
      `${account.name} (${account.firm}) — ${traderName}`,
      `Stage: ${account.stage.toUpperCase()} | Size: ${formatMoney(account.accountSize, currency)}`,
      `Equity: ${formatMoney(account.currentBalance, currency)} (${formatMoney(pnl, currency, true)} / ${pnlPct.toFixed(1)}%)`,
      `Total Payouts: ${formatMoney(payouts, currency)} | Total Spends: ${formatMoney(spends, currency)}`,
      `Net Cashflow: ${formatMoney(net, currency, true)}${roi !== null ? ` (${roi >= 0 ? '+' : ''}${roi}% ROI)` : ''}`,
    ].join('\n');
    onCopyText(summary);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-[28px] bg-white dark:bg-[#12151d] border border-slate-200 dark:border-white/10 shadow-2xl p-6 space-y-5"
      >
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Account Showcase Card
          </p>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close account showcase"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Shareable Visual Showcase Card */}
        <div
          className="rounded-[22px] p-6 text-white relative overflow-hidden"
          style={{
            background: `radial-gradient(circle at 85% 15%, ${tagColor}66 0%, transparent 52%), linear-gradient(145deg, #161b26 0%, #0b0d13 100%)`,
          }}
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-slate-300">
                {account.firm} · {account.profitSplitPct}% Profit Split · {account.stage}
              </p>
              <h3 className="text-2xl font-bold tracking-tight mt-1">{account.name}</h3>
            </div>
            <span className="font-mono-num text-sm font-semibold text-slate-300">
              {formatCompactMoney(account.accountSize, currency)}
            </span>
          </div>

          <div className="mt-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs text-slate-400">Current Equity</p>
              <p className="font-mono-num text-3xl font-bold tracking-tight mt-0.5">
                {formatMoney(account.currentBalance, currency)}
              </p>
              <p
                className={`font-mono-num text-xs font-semibold mt-1 ${
                  pnl >= 0 ? 'text-emerald-400' : 'text-rose-400'
                }`}
              >
                {formatMoney(pnl, currency, true)} ({pnlPct >= 0 ? '+' : ''}
                {pnlPct.toFixed(2)}%)
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-slate-400">Trader</p>
              <p className="text-sm font-semibold text-slate-200">{traderName}</p>
              {account.payoutWindowDate && (
                <p className="font-mono-num text-xs text-slate-400 mt-0.5">
                  Window: {account.payoutWindowDate}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-4 mt-6 pt-4 border-t border-white/12">
            <div>
              <p className="text-[11px] text-slate-400">Withdrawn</p>
              <p className="font-mono-num text-base font-bold text-emerald-400 mt-0.5">
                {formatMoney(payouts, currency)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400">Total Spends</p>
              <p className="font-mono-num text-base font-bold text-rose-400 mt-0.5">
                {formatMoney(spends, currency)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-[11px] text-slate-400">Net ROI</p>
              <p className="font-mono-num text-base font-bold text-white mt-0.5">
                {roi === null ? '—' : `${roi >= 0 ? '+' : ''}${roi}%`}
              </p>
            </div>
          </div>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickLog('payout', account.id);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Payout
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onQuickLog('spend', account.id);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/8 hover:bg-slate-200 dark:hover:bg-white/14 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Log Spend
            </button>
            <button
              type="button"
              onClick={handleCopyCard}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-white/8 hover:bg-slate-200 dark:hover:bg-white/14 text-slate-800 dark:text-slate-200 text-xs font-semibold cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Stats
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onToggleShowcase(account)}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/8 cursor-pointer"
            >
              {account.showInShowcase ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              {account.showInShowcase ? 'In Showcase' : 'Hidden'}
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(account);
              }}
              className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-accent hover:bg-accent-soft cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              Edit
            </button>
          </div>
        </div>

        {account.notes && (
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            {account.notes}
          </p>
        )}

        {/* Linked Spends & Payouts History */}
        <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-white/10">
          <h4 className="text-xs font-semibold text-slate-500 dark:text-slate-400">
            Account Cashflow History ({linked.length})
          </h4>
          {linked.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              No spends or payouts linked to this account yet.
            </p>
          ) : (
            <div className="divide-y divide-slate-200/70 dark:divide-white/8">
              {linked.map((e) => (
                <div key={e.id} className="py-2.5 flex items-center justify-between gap-3 text-sm">
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {e.title}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {e.category} · {e.entryDate} · {e.status}
                    </p>
                  </div>
                  <span
                    className={`font-mono-num font-semibold shrink-0 ${
                      e.type === 'payout'
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {e.type === 'payout' ? '+' : '-'}
                    {formatMoney(e.amount, currency)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
