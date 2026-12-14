export type CurrencyCode = 'USD' | 'EUR' | 'GBP';
export type ThemeMode = 'light' | 'dark' | 'auto';
export type WallpaperId =
  | 'ash'
  | 'sand'
  | 'sage'
  | 'aurora'
  | 'smoke'
  | 'tide'
  | 'bloom'
  | 'ember'
  | 'grove'
  | 'dusk';

export type AccentId = 'blue' | 'purple' | 'pink' | 'orange' | 'green' | 'teal' | 'slate';
export type GlassMode = 'clear' | 'tinted';

export type AccountType = 'prop' | 'personal';
export type AccountStage = 'evaluation' | 'funded' | 'live' | 'breached';
export type AccountAccentTag = 'blue' | 'purple' | 'pink' | 'orange' | 'green' | 'teal' | 'amber';

export type EntryType = 'spend' | 'payout';
export type EntryStatus = 'pending' | 'completed';

export type CashflowCategory =
  | 'Challenge Fee'
  | 'Reset Fee'
  | 'Activation Fee'
  | 'Data & Platform'
  | 'Mentorship & Tools'
  | 'Profit Split'
  | 'Personal Withdrawal'
  | 'Refund & Rebate';

export const SPEND_CATEGORIES: CashflowCategory[] = [
  'Challenge Fee',
  'Reset Fee',
  'Activation Fee',
  'Data & Platform',
  'Mentorship & Tools',
];

export const PAYOUT_CATEGORIES: CashflowCategory[] = [
  'Profit Split',
  'Personal Withdrawal',
  'Refund & Rebate',
];

export const ALL_CATEGORIES: CashflowCategory[] = [...SPEND_CATEGORIES, ...PAYOUT_CATEGORIES];

export interface UserProfile {
  ownerId: string;
  displayName: string;
  currency: CurrencyCode;
  monthlyPayoutGoal: number;
  monthlySpendCap: number;
  theme: ThemeMode;
  wallpaper: WallpaperId;
  accent: AccentId;
  glassMode: GlassMode;
  reduceTransparency: boolean;
  sessionMinutes: number;
  breakMinutes: number;
  seededDemo: boolean;
}

export interface TradingAccount {
  id: string;
  ownerId: string;
  name: string;
  firm: string;
  accountType: AccountType;
  stage: AccountStage;
  accountSize: number;
  currentBalance: number;
  profitTarget: number;
  maxDrawdown: number;
  profitSplitPct: number;
  payoutWindowDate: string; // YYYY-MM-DD or ''
  showInShowcase: boolean;
  accentTag: AccountAccentTag;
  notes: string;
}

export interface CashflowEntry {
  id: string;
  ownerId: string;
  accountId: string;
  accountName: string;
  firm: string;
  type: EntryType;
  category: CashflowCategory;
  title: string;
  amount: number;
  status: EntryStatus;
  entryDate: string; // YYYY-MM-DD
  notes: string;
}

export type ActiveTab = 'overview' | 'accounts' | 'ledger' | 'insights' | 'settings';

export interface IslandNotification {
  id: string;
  message: string;
  tone: 'neutral' | 'success' | 'warning';
  undoAction?: () => void;
}

export interface AccentConfig {
  id: AccentId;
  label: string;
  hex: string;
  hoverHex: string;
  softRgba: string;
  ringRgba: string;
}

export const ACCENT_PRESETS: AccentConfig[] = [
  { id: 'blue', label: 'Blue', hex: '#3b82f6', hoverHex: '#2563eb', softRgba: 'rgba(59, 130, 246, 0.16)', ringRgba: 'rgba(59, 130, 246, 0.35)' },
  { id: 'purple', label: 'Purple', hex: '#8b5cf6', hoverHex: '#7c3aed', softRgba: 'rgba(139, 92, 246, 0.16)', ringRgba: 'rgba(139, 92, 246, 0.35)' },
  { id: 'pink', label: 'Pink', hex: '#ec4899', hoverHex: '#db2777', softRgba: 'rgba(236, 72, 153, 0.16)', ringRgba: 'rgba(236, 72, 153, 0.35)' },
  { id: 'orange', label: 'Orange', hex: '#f97316', hoverHex: '#ea580c', softRgba: 'rgba(249, 115, 22, 0.16)', ringRgba: 'rgba(249, 115, 22, 0.35)' },
  { id: 'green', label: 'Green', hex: '#10b981', hoverHex: '#059669', softRgba: 'rgba(16, 185, 129, 0.16)', ringRgba: 'rgba(16, 185, 129, 0.35)' },
  { id: 'teal', label: 'Teal', hex: '#14b8a6', hoverHex: '#0d9488', softRgba: 'rgba(20, 184, 166, 0.16)', ringRgba: 'rgba(20, 184, 166, 0.35)' },
  { id: 'slate', label: 'Graphite', hex: '#64748b', hoverHex: '#475569', softRgba: 'rgba(100, 116, 139, 0.18)', ringRgba: 'rgba(100, 116, 139, 0.35)' },
];

export interface WallpaperConfig {
  id: WallpaperId;
  label: string;
  previewBg: string;
}

export const WALLPAPER_PRESETS: WallpaperConfig[] = [
  { id: 'ash', label: 'Ash', previewBg: 'linear-gradient(135deg, #272b36 0%, #111319 100%)' },
  { id: 'sand', label: 'Sand', previewBg: 'linear-gradient(135deg, #524130 0%, #231c15 100%)' },
  { id: 'sage', label: 'Sage', previewBg: 'linear-gradient(135deg, #244034 0%, #101d17 100%)' },
  { id: 'aurora', label: 'Aurora', previewBg: 'linear-gradient(135deg, #4f46e5 0%, #0f766e 55%, #0c1222 100%)' },
  { id: 'smoke', label: 'Smoke', previewBg: 'linear-gradient(135deg, #475569 0%, #161a21 100%)' },
  { id: 'tide', label: 'Tide', previewBg: 'linear-gradient(135deg, #2563eb 0%, #0284c7 55%, #0a1628 100%)' },
  { id: 'bloom', label: 'Bloom', previewBg: 'linear-gradient(135deg, #db2777 0%, #7c3aed 58%, #1a0f24 100%)' },
  { id: 'ember', label: 'Ember', previewBg: 'linear-gradient(135deg, #ea580c 0%, #be123c 58%, #1d0e0b 100%)' },
  { id: 'grove', label: 'Grove', previewBg: 'linear-gradient(135deg, #10b981 0%, #047857 58%, #0a1b14 100%)' },
  { id: 'dusk', label: 'Dusk', previewBg: 'linear-gradient(135deg, #6366f1 0%, #e11d48 58%, #151126 100%)' },
];

export const ACCOUNT_TAG_COLORS: Record<AccountAccentTag, string> = {
  blue: '#3b82f6',
  purple: '#8b5cf6',
  pink: '#ec4899',
  orange: '#f97316',
  green: '#10b981',
  teal: '#14b8a6',
  amber: '#f59e0b',
};

export const CURRENCY_SYMBOLS: Record<CurrencyCode, string> = {
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function formatMoney(amount: number, currency: CurrencyCode = 'USD', showSign = false): string {
  const sym = CURRENCY_SYMBOLS[currency] || '$';
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: abs % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  if (amount < 0) return `-${sym}${formatted}`;
  if (showSign && amount > 0) return `+${sym}${formatted}`;
  return `${sym}${formatted}`;
}

export function formatCompactMoney(amount: number, currency: CurrencyCode = 'USD'): string {
  const sym = CURRENCY_SYMBOLS[currency] || '$';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}${sym}${(abs / 1_000_000).toFixed(1)}M`;
  if (abs >= 1_000) {
    const k = abs / 1_000;
    return `${sign}${sym}${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}K`;
  }
  return `${sign}${sym}${abs.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}
