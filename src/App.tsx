import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { LogIn, Sparkles } from 'lucide-react';
import {
  ACCENT_PRESETS,
  type AccountStage,
  type ActiveTab,
  type CashflowEntry,
  type EntryStatus,
  type EntryType,
  type IslandNotification,
  type TradingAccount,
  type UserProfile,
} from './types/trading';
import {
  auth,
  clearAllUserDataFromCloud,
  createAccountDoc,
  createEntryDoc,
  deleteAccountDoc,
  deleteEntryDoc,
  ensureUserProfile,
  makeSafeId,
  seedSamplePortfolioToCloud,
  signInWithGoogle,
  signOutUser,
  subscribeUserAccounts,
  subscribeUserEntries,
  updateAccountDoc,
  updateEntryDoc,
  updateUserProfileDoc,
} from './lib/firebase';
import { DEMO_ACCOUNTS, DEMO_ENTRIES, DEMO_PROFILE } from './lib/demoData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { DynamicIsland } from './components/DynamicIsland';
import { SidebarRail } from './components/SidebarRail';
import { OverviewView } from './components/OverviewView';
import { AccountsView } from './components/AccountsView';
import { LedgerView } from './components/LedgerView';
import { InsightsView } from './components/InsightsView';
import { SettingsView } from './components/SettingsView';
import { AccountInspectModal, AccountModal, EntryModal } from './components/Modals';

const LOCAL_PROFILE_KEY = 'vaultline_demo_profile_v1';
const LOCAL_ACCOUNTS_KEY = 'vaultline_demo_accounts_v1';
const LOCAL_ENTRIES_KEY = 'vaultline_demo_entries_v1';

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function WorkspaceApp() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  // Data state (backed by Firestore when signed in, local demo when guest)
  const [profile, setProfile] = useState<UserProfile>(() =>
    loadLocal(LOCAL_PROFILE_KEY, DEMO_PROFILE)
  );
  const [accounts, setAccounts] = useState<TradingAccount[]>(() =>
    loadLocal(LOCAL_ACCOUNTS_KEY, DEMO_ACCOUNTS)
  );
  const [entries, setEntries] = useState<CashflowEntry[]>(() =>
    loadLocal(LOCAL_ENTRIES_KEY, DEMO_ENTRIES)
  );

  // Modals state
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<TradingAccount | null>(null);
  const [inspectingAccountId, setInspectingAccountId] = useState<string | null>(null);

  const [entryModalOpen, setEntryModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<CashflowEntry | null>(null);
  const [entryPresetType, setEntryPresetType] = useState<EntryType>('payout');
  const [entryPresetAccountId, setEntryPresetAccountId] = useState<string | undefined>(undefined);
  const [entryPresetDate, setEntryPresetDate] = useState<string | undefined>(undefined);

  // Floating notification banner
  const [notification, setNotification] = useState<IslandNotification | null>(null);
  const notifTimerRef = useRef<number | null>(null);

  const pushNotification = useCallback(
    (message: string, tone: IslandNotification['tone'] = 'neutral', undoAction?: () => void) => {
      if (notifTimerRef.current) window.clearTimeout(notifTimerRef.current);
      setNotification({
        id: String(Date.now()),
        message,
        tone,
        undoAction,
      });
      notifTimerRef.current = window.setTimeout(() => {
        setNotification(null);
      }, 4500);
    },
    []
  );

  // Apply Theme, Accent, Glass, and Reduce Transparency live
  useEffect(() => {
    const root = document.documentElement;
    const media = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        profile.theme === 'dark' || (profile.theme === 'auto' && media.matches);
      root.classList.toggle('dark', shouldBeDark);
    };
    applyTheme();
    media.addEventListener('change', applyTheme);

    const accentObj =
      ACCENT_PRESETS.find((a) => a.id === profile.accent) ?? ACCENT_PRESETS[0];
    root.style.setProperty('--accent', accentObj.hex);
    root.style.setProperty('--accent-hover', accentObj.hoverHex);
    root.style.setProperty('--accent-soft', accentObj.softRgba);
    root.style.setProperty('--accent-ring', accentObj.ringRgba);

    root.setAttribute('data-glass', profile.glassMode);
    root.setAttribute('data-reduce-transparency', String(profile.reduceTransparency));

    return () => media.removeEventListener('change', applyTheme);
  }, [profile.theme, profile.accent, profile.glassMode, profile.reduceTransparency]);

  // Persist guest edits to localStorage when not signed in
  useEffect(() => {
    if (user) return;
    try {
      localStorage.setItem(LOCAL_PROFILE_KEY, JSON.stringify(profile));
      localStorage.setItem(LOCAL_ACCOUNTS_KEY, JSON.stringify(accounts));
      localStorage.setItem(LOCAL_ENTRIES_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota errors in sandboxed iframes
    }
  }, [user, profile, accounts, entries]);

  // Auth Listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Firestore Subscriptions (only when authReady && user)
  const uid = user?.uid;
  useEffect(() => {
    if (!authReady) return;
    if (!uid || !user) {
      setProfile(loadLocal(LOCAL_PROFILE_KEY, DEMO_PROFILE));
      setAccounts(loadLocal(LOCAL_ACCOUNTS_KEY, DEMO_ACCOUNTS));
      setEntries(loadLocal(LOCAL_ENTRIES_KEY, DEMO_ENTRIES));
      setCloudLoading(false);
      return;
    }

    let cancelled = false;
    let unsubAccounts: (() => void) | null = null;
    let unsubEntries: (() => void) | null = null;

    setCloudLoading(true);
    ensureUserProfile(user)
      .then((loadedProfile) => {
        if (cancelled) return;
        setProfile(loadedProfile);
        unsubAccounts = subscribeUserAccounts(
          uid,
          (items) => {
            setAccounts(items);
            setCloudLoading(false);
          },
          (err) => setFatalError(err)
        );
        unsubEntries = subscribeUserEntries(
          uid,
          (items) => setEntries(items),
          (err) => setFatalError(err)
        );
      })
      .catch((err) => {
        if (!cancelled) setFatalError(err as Error);
      });

    return () => {
      cancelled = true;
      unsubAccounts?.();
      unsubEntries?.();
    };
  }, [authReady, uid, user]);

  if (fatalError) {
    throw fatalError;
  }

  // Auth Actions
  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
      pushNotification('Signed in — cloud journal synced', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError(msg);
      }
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    pushNotification('Signed out — switched to local preview');
  };

  // Profile Updates
  const handleUpdateProfile = useCallback(
    async (patch: Partial<Omit<UserProfile, 'ownerId'>>) => {
      setProfile((prev) => ({ ...prev, ...patch }));
      if (uid) {
        await updateUserProfileDoc(uid, patch);
      }
    },
    [uid]
  );

  // Account CRUD
  const handleSaveAccount = async (data: Omit<TradingAccount, 'id' | 'ownerId'>) => {
    if (editingAccount) {
      if (uid) {
        await updateAccountDoc(uid, editingAccount.id, data);
      } else {
        setAccounts((prev) =>
          prev.map((a) => (a.id === editingAccount.id ? { ...a, ...data } : a))
        );
      }
      pushNotification(`Updated ${data.name}`, 'success');
    } else {
      if (uid) {
        await createAccountDoc(uid, data);
      } else {
        const created: TradingAccount = {
          ...data,
          id: makeSafeId('acc'),
          ownerId: 'demo',
        };
        setAccounts((prev) => [created, ...prev]);
      }
      pushNotification(`Added ${data.name} to showcase`, 'success');
    }
  };

  const handleDeleteAccount = async (acc: TradingAccount) => {
    if (uid) {
      await deleteAccountDoc(uid, acc.id);
    } else {
      setAccounts((prev) => prev.filter((a) => a.id !== acc.id));
    }
    pushNotification(`Removed ${acc.name}`, 'warning');
  };

  const handleChangeAccountStage = async (acc: TradingAccount, nextStage: AccountStage) => {
    const prevStage = acc.stage;
    if (uid) {
      await updateAccountDoc(uid, acc.id, { stage: nextStage });
    } else {
      setAccounts((prev) =>
        prev.map((a) => (a.id === acc.id ? { ...a, stage: nextStage } : a))
      );
    }
    pushNotification(`Moved ${acc.name} to ${nextStage}`, 'success', () => {
      if (uid) {
        void updateAccountDoc(uid, acc.id, { stage: prevStage });
      } else {
        setAccounts((prev) =>
          prev.map((a) => (a.id === acc.id ? { ...a, stage: prevStage } : a))
        );
      }
    });
  };

  const handleToggleShowcase = async (acc: TradingAccount) => {
    const next = !acc.showInShowcase;
    if (uid) {
      await updateAccountDoc(uid, acc.id, { showInShowcase: next });
    } else {
      setAccounts((prev) =>
        prev.map((a) => (a.id === acc.id ? { ...a, showInShowcase: next } : a))
      );
    }
    pushNotification(
      next ? `${acc.name} featured in showcase` : `${acc.name} hidden from showcase`
    );
  };

  // Entry CRUD
  const handleSaveEntry = async (data: Omit<CashflowEntry, 'id' | 'ownerId'>) => {
    if (editingEntry) {
      if (uid) {
        await updateEntryDoc(uid, editingEntry.id, data);
      } else {
        setEntries((prev) =>
          prev.map((e) => (e.id === editingEntry.id ? { ...e, ...data } : e))
        );
      }
      pushNotification(`Updated ${data.title}`, 'success');
    } else {
      if (uid) {
        await createEntryDoc(uid, data);
      } else {
        const created: CashflowEntry = {
          ...data,
          id: makeSafeId('ent'),
          ownerId: 'demo',
        };
        setEntries((prev) => [created, ...prev]);
      }
      pushNotification(
        data.type === 'payout' ? `Logged payout: ${data.title}` : `Logged spend: ${data.title}`,
        data.type === 'payout' ? 'success' : 'neutral'
      );
    }
  };

  const handleDeleteEntry = async (entry: CashflowEntry) => {
    if (uid) {
      await deleteEntryDoc(uid, entry.id);
    } else {
      setEntries((prev) => prev.filter((e) => e.id !== entry.id));
    }
    pushNotification(`Deleted ${entry.title}`, 'warning');
  };

  const handleMoveEntryStatus = async (entry: CashflowEntry, nextStatus: EntryStatus) => {
    const prevStatus = entry.status;
    if (uid) {
      await updateEntryDoc(uid, entry.id, { status: nextStatus });
    } else {
      setEntries((prev) =>
        prev.map((e) => (e.id === entry.id ? { ...e, status: nextStatus } : e))
      );
    }
    pushNotification(
      nextStatus === 'completed'
        ? `Settled: ${entry.title}`
        : `Marked pending: ${entry.title}`,
      nextStatus === 'completed' ? 'success' : 'neutral',
      () => {
        if (uid) {
          void updateEntryDoc(uid, entry.id, { status: prevStatus });
        } else {
          setEntries((prev) =>
            prev.map((e) => (e.id === entry.id ? { ...e, status: prevStatus } : e))
          );
        }
      }
    );
  };

  const handleToggleEntryStatus = (entry: CashflowEntry) => {
    void handleMoveEntryStatus(entry, entry.status === 'completed' ? 'pending' : 'completed');
  };

  // CSV Export
  const handleExportCsv = () => {
    const header = ['Date', 'Type', 'Title', 'Account', 'Firm', 'Category', 'Status', 'Amount', 'Notes'];
    const rows = entries.map((e) => [
      e.entryDate,
      e.type,
      `"${e.title.replace(/"/g, '""')}"`,
      `"${e.accountName.replace(/"/g, '""')}"`,
      `"${e.firm.replace(/"/g, '""')}"`,
      `"${e.category.replace(/"/g, '""')}"`,
      e.status,
      e.type === 'payout' ? e.amount : -e.amount,
      `"${e.notes.replace(/"/g, '""')}"`,
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ledger-pro-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    pushNotification('Exported ledger CSV', 'success');
  };

  const handleCopySummary = (text: string) => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text);
    }
    pushNotification('Copied showcase summary to clipboard', 'success');
  };

  const handleSeedCloudSamples = async () => {
    if (!uid) return;
    await seedSamplePortfolioToCloud(uid, DEMO_ACCOUNTS, DEMO_ENTRIES);
    setProfile((p) => ({ ...p, seededDemo: true }));
    pushNotification('Sample portfolio added to cloud', 'success');
  };

  const handleResetDemoData = () => {
    setProfile(DEMO_PROFILE);
    setAccounts(DEMO_ACCOUNTS);
    setEntries(DEMO_ENTRIES);
    pushNotification('Restored demo trading workspace', 'neutral');
  };

  const handleClearAllData = async () => {
    if (uid) {
      await clearAllUserDataFromCloud(uid);
      setProfile((p) => ({ ...p, seededDemo: false }));
      setAccounts([]);
      setEntries([]);
    } else {
      setAccounts([]);
      setEntries([]);
    }
    pushNotification('Cleared all accounts and ledger entries', 'warning');
  };

  const inspectingAccount = useMemo(
    () => accounts.find((a) => a.id === inspectingAccountId) ?? null,
    [accounts, inspectingAccountId]
  );

  return (
    <div
      className={`min-h-screen w-full wallpaper-canvas wp-${profile.wallpaper} text-slate-950 dark:text-slate-100 transition-colors`}
    >
      {/* Floating Notifications */}
      <DynamicIsland
        notification={notification}
        onDismissNotification={() => setNotification(null)}
      />

      {/* Floating Glass Rail */}
      <SidebarRail
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        userPhotoUrl={user?.photoURL}
        userName={profile.displayName}
        isSignedIn={Boolean(user)}
        onAuthClick={() => {
          if (user) setActiveTab('settings');
          else void handleSignIn();
        }}
      />

      {/* Main Content Viewport */}
      <main className="md:pl-24 pr-4 pl-4 sm:px-8 pt-10 pb-24 md:pb-12 max-w-[1260px] mx-auto">
        {/* Clean Brand Wordmark */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-sm font-bold tracking-tight text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Ledger Pro
          </button>
        </div>

        {/* Subtle Cloud Sync Callout when in Preview Mode */}
        {authReady && !user && (
          <div className="mb-5 glass-panel rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-600 dark:text-slate-300">
              Previewing sample trading portfolio. Sign in with Google to save your own accounts,
              spends, and payouts in the cloud.
            </p>
            <button
              type="button"
              onClick={() => void handleSignIn()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-accent text-white text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              Sign In with Google
            </button>
          </div>
        )}

        {/* Cloud Empty Onboarding Strip when freshly signed in */}
        {user && !cloudLoading && accounts.length === 0 && entries.length === 0 && (
          <div className="mb-5 glass-panel rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-slate-950 dark:text-white">
                Your cloud journal is ready
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Add your first prop or personal trading account, or load starter sample data to
                explore.
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!profile.seededDemo && (
                <button
                  type="button"
                  onClick={() => void handleSeedCloudSamples()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-accent-soft text-accent text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Load Sample Portfolio
                </button>
              )}
              <button
                type="button"
                onClick={() => {
                  setEditingAccount(null);
                  setAccountModalOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-accent text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Add First Account
              </button>
            </div>
          </div>
        )}

        {authError && (
          <div className="mb-5 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-600 dark:text-rose-300">
            Sign-in notice: {authError}
          </div>
        )}

        {cloudLoading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-4">
            {[1, 2, 3, 4].map((n) => (
              <div
                key={n}
                className="glass-panel rounded-[24px] h-56 animate-pulse bg-slate-900/5 dark:bg-white/5"
              />
            ))}
          </div>
        ) : activeTab === 'overview' ? (
          <OverviewView
            profile={profile}
            accounts={accounts}
            entries={entries}
            onOpenNewEntry={(presetType = 'payout', presetAccountId) => {
              setEditingEntry(null);
              setEntryPresetType(presetType);
              setEntryPresetAccountId(presetAccountId);
              setEntryPresetDate(undefined);
              setEntryModalOpen(true);
            }}
            onToggleEntryStatus={handleToggleEntryStatus}
            onNavigate={setActiveTab}
            onSelectAccount={(acc) => setInspectingAccountId(acc.id)}
          />
        ) : activeTab === 'accounts' ? (
          <AccountsView
            accounts={accounts}
            entries={entries}
            currency={profile.currency}
            onAddAccount={() => {
              setEditingAccount(null);
              setAccountModalOpen(true);
            }}
            onEditAccount={(acc) => {
              setEditingAccount(acc);
              setAccountModalOpen(true);
            }}
            onInspectAccount={(acc) => setInspectingAccountId(acc.id)}
            onChangeStage={(acc, stage) => void handleChangeAccountStage(acc, stage)}
            onToggleShowcase={(acc) => void handleToggleShowcase(acc)}
            onQuickLogEntry={(type, accId) => {
              setEditingEntry(null);
              setEntryPresetType(type);
              setEntryPresetAccountId(accId);
              setEntryPresetDate(undefined);
              setEntryModalOpen(true);
            }}
            onCopySummary={handleCopySummary}
          />
        ) : activeTab === 'ledger' ? (
          <LedgerView
            entries={entries}
            accounts={accounts}
            currency={profile.currency}
            onAddEntry={(presetType = 'payout', presetDate) => {
              setEditingEntry(null);
              setEntryPresetType(presetType);
              setEntryPresetAccountId(undefined);
              setEntryPresetDate(presetDate);
              setEntryModalOpen(true);
            }}
            onEditEntry={(entry) => {
              setEditingEntry(entry);
              setEntryPresetDate(undefined);
              setEntryModalOpen(true);
            }}
            onDeleteEntry={(entry) => void handleDeleteEntry(entry)}
            onToggleStatus={handleToggleEntryStatus}
            onMoveEntryStatus={(entry, nextStatus) => void handleMoveEntryStatus(entry, nextStatus)}
          />
        ) : activeTab === 'insights' ? (
          <InsightsView
            accounts={accounts}
            entries={entries}
            currency={profile.currency}
            onExportCsv={handleExportCsv}
            onEditEntry={(entry) => {
              setEditingEntry(entry);
              setEntryPresetDate(undefined);
              setEntryModalOpen(true);
            }}
            onToggleStatus={handleToggleEntryStatus}
            onAddEntryForDate={(type, dateStr) => {
              setEditingEntry(null);
              setEntryPresetType(type);
              setEntryPresetAccountId(undefined);
              setEntryPresetDate(dateStr);
              setEntryModalOpen(true);
            }}
          />
        ) : (
          <SettingsView
            profile={profile}
            isSignedIn={Boolean(user)}
            userEmail={user?.email}
            userPhotoUrl={user?.photoURL}
            onUpdateProfile={(patch) => void handleUpdateProfile(patch)}
            onSignIn={() => void handleSignIn()}
            onSignOut={() => void handleSignOut()}
            onExportCsv={handleExportCsv}
            onSeedSampleData={handleSeedCloudSamples}
            onResetDemoData={handleResetDemoData}
            onClearAllData={handleClearAllData}
            hasData={accounts.length > 0 || entries.length > 0}
          />
        )}
      </main>

      {/* Modals */}
      <AccountModal
        open={accountModalOpen}
        initial={editingAccount}
        onClose={() => setAccountModalOpen(false)}
        onSave={handleSaveAccount}
        onDelete={handleDeleteAccount}
      />

      <EntryModal
        open={entryModalOpen}
        initial={editingEntry}
        presetType={entryPresetType}
        presetAccountId={entryPresetAccountId}
        presetDate={entryPresetDate}
        accounts={accounts}
        onClose={() => setEntryModalOpen(false)}
        onSave={handleSaveEntry}
        onDelete={handleDeleteEntry}
      />

      <AccountInspectModal
        account={inspectingAccount}
        entries={entries}
        currency={profile.currency}
        traderName={profile.displayName}
        onClose={() => setInspectingAccountId(null)}
        onEdit={(acc) => {
          setEditingAccount(acc);
          setAccountModalOpen(true);
        }}
        onToggleShowcase={(acc) => void handleToggleShowcase(acc)}
        onQuickLog={(type, accId) => {
          setEditingEntry(null);
          setEntryPresetType(type);
          setEntryPresetAccountId(accId);
          setEntryPresetDate(undefined);
          setEntryModalOpen(true);
        }}
        onCopyText={handleCopySummary}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <WorkspaceApp />
    </ErrorBoundary>
  );
}
