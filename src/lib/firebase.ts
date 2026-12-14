import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  getDocFromServer,
  getFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import {
  ALL_CATEGORIES,
  type CashflowEntry,
  type TradingAccount,
  type UserProfile,
} from '../types/trading';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export async function signInWithGoogle(): Promise<User> {
  const res = await signInWithPopup(auth, googleProvider);
  return res.user;
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const DATE_REGEX = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;

export function makeSafeId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 14);
  const id = `${prefix}_${rand}`;
  return SAFE_ID_REGEX.test(id) ? id.slice(0, 64) : `${prefix}_${Date.now()}`;
}

function clampString(val: string, maxLen: number, fallback = ''): string {
  const trimmed = (val ?? '').trim();
  if (!trimmed) return fallback;
  return trimmed.slice(0, maxLen);
}

function clampNum(val: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function buildDefaultProfile(uid: string, displayName?: string | null): UserProfile {
  return {
    ownerId: uid,
    displayName: clampString(displayName || 'Trader', 80, 'Trader'),
    currency: 'USD',
    monthlyPayoutGoal: 10000,
    monthlySpendCap: 1500,
    theme: 'dark',
    wallpaper: 'ash',
    accent: 'blue',
    glassMode: 'tinted',
    reduceTransparency: false,
    sessionMinutes: 45,
    breakMinutes: 10,
    seededDemo: false,
  };
}

export async function ensureUserProfile(user: User): Promise<UserProfile> {
  const path = `users/${user.uid}`;
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      return {
        ...buildDefaultProfile(user.uid, user.displayName),
        ...(data as Partial<UserProfile>),
        ownerId: user.uid,
      };
    }
    const fresh = buildDefaultProfile(user.uid, user.displayName);
    await setDoc(ref, {
      ...fresh,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return fresh;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateUserProfileDoc(
  uid: string,
  updates: Partial<Omit<UserProfile, 'ownerId'>>
): Promise<void> {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  const sanitized: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.displayName !== undefined) {
    sanitized.displayName = clampString(updates.displayName, 80, 'Trader');
  }
  if (updates.currency !== undefined) sanitized.currency = updates.currency;
  if (updates.monthlyPayoutGoal !== undefined) {
    sanitized.monthlyPayoutGoal = clampNum(updates.monthlyPayoutGoal, 100, 10000000);
  }
  if (updates.monthlySpendCap !== undefined) {
    sanitized.monthlySpendCap = clampNum(updates.monthlySpendCap, 50, 1000000);
  }
  if (updates.theme !== undefined) sanitized.theme = updates.theme;
  if (updates.wallpaper !== undefined) sanitized.wallpaper = updates.wallpaper;
  if (updates.accent !== undefined) sanitized.accent = updates.accent;
  if (updates.glassMode !== undefined) sanitized.glassMode = updates.glassMode;
  if (updates.reduceTransparency !== undefined) {
    sanitized.reduceTransparency = Boolean(updates.reduceTransparency);
  }
  if (updates.sessionMinutes !== undefined) {
    sanitized.sessionMinutes = clampNum(updates.sessionMinutes, 5, 180);
  }
  if (updates.breakMinutes !== undefined) {
    sanitized.breakMinutes = clampNum(updates.breakMinutes, 1, 60);
  }
  if (updates.seededDemo !== undefined) {
    sanitized.seededDemo = Boolean(updates.seededDemo);
  }

  try {
    await updateDoc(ref, sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserAccounts(
  uid: string,
  onData: (accounts: TradingAccount[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/accounts`;
  const q = query(
    collection(db, 'users', uid, 'accounts'),
    where('ownerId', '==', uid),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs
        .map((d) => {
          const raw = d.data();
          const ts = raw.createdAt?.toMillis ? raw.createdAt.toMillis() : 0;
          return {
            ts,
            item: {
              id: d.id,
              ownerId: String(raw.ownerId ?? uid),
              name: String(raw.name ?? ''),
              firm: String(raw.firm ?? ''),
              accountType: raw.accountType === 'personal' ? 'personal' : 'prop',
              stage: (['evaluation', 'funded', 'live', 'breached'].includes(raw.stage)
                ? raw.stage
                : 'evaluation') as TradingAccount['stage'],
              accountSize: Number(raw.accountSize ?? 0),
              currentBalance: Number(raw.currentBalance ?? 0),
              profitTarget: Number(raw.profitTarget ?? 0),
              maxDrawdown: Number(raw.maxDrawdown ?? 0),
              profitSplitPct: Number(raw.profitSplitPct ?? 80),
              payoutWindowDate: String(raw.payoutWindowDate ?? ''),
              showInShowcase: Boolean(raw.showInShowcase ?? true),
              accentTag: (raw.accentTag ?? 'blue') as TradingAccount['accentTag'],
              notes: String(raw.notes ?? ''),
            } as TradingAccount,
          };
        })
        .sort((a, b) => b.ts - a.ts)
        .map((x) => x.item);
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export function subscribeUserEntries(
  uid: string,
  onData: (entries: CashflowEntry[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/entries`;
  const q = query(
    collection(db, 'users', uid, 'entries'),
    where('ownerId', '==', uid),
    limit(200)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const items: CashflowEntry[] = snapshot.docs
        .map((d) => {
          const raw = d.data();
          return {
            id: d.id,
            ownerId: String(raw.ownerId ?? uid),
            accountId: String(raw.accountId ?? ''),
            accountName: String(raw.accountName ?? ''),
            firm: String(raw.firm ?? ''),
            type: (raw.type === 'payout' ? 'payout' : 'spend') as CashflowEntry['type'],
            category: (ALL_CATEGORIES.includes(raw.category)
              ? raw.category
              : 'Challenge Fee') as CashflowEntry['category'],
            title: String(raw.title ?? ''),
            amount: Number(raw.amount ?? 0),
            status: (raw.status === 'pending' ? 'pending' : 'completed') as CashflowEntry['status'],
            entryDate: String(raw.entryDate ?? ''),
            notes: String(raw.notes ?? ''),
          };
        })
        .sort((a, b) => b.entryDate.localeCompare(a.entryDate));
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped as Error);
      }
    }
  );
}

export async function createAccountDoc(
  uid: string,
  input: Omit<TradingAccount, 'id' | 'ownerId'>
): Promise<string> {
  const id = makeSafeId('acc');
  const path = `users/${uid}/accounts/${id}`;
  const payload = {
    ownerId: uid,
    name: clampString(input.name, 100, 'Trading Account'),
    firm: clampString(input.firm, 60, 'Prop Firm'),
    accountType: input.accountType === 'personal' ? 'personal' : 'prop',
    stage: input.stage,
    accountSize: clampNum(input.accountSize, 0, 100000000),
    currentBalance: clampNum(input.currentBalance, 0, 100000000),
    profitTarget: clampNum(input.profitTarget, 0, 10000000),
    maxDrawdown: clampNum(input.maxDrawdown, 0, 10000000),
    profitSplitPct: clampNum(input.profitSplitPct, 0, 100),
    payoutWindowDate: clampString(input.payoutWindowDate, 32, ''),
    showInShowcase: Boolean(input.showInShowcase),
    accentTag: input.accentTag,
    notes: clampString(input.notes, 400, ''),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'accounts', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccountDoc(
  uid: string,
  accountId: string,
  updates: Partial<Omit<TradingAccount, 'id' | 'ownerId'>>
): Promise<void> {
  const path = `users/${uid}/accounts/${accountId}`;
  const sanitized: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.name !== undefined) sanitized.name = clampString(updates.name, 100, 'Account');
  if (updates.firm !== undefined) sanitized.firm = clampString(updates.firm, 60, 'Firm');
  if (updates.accountType !== undefined) sanitized.accountType = updates.accountType;
  if (updates.stage !== undefined) sanitized.stage = updates.stage;
  if (updates.accountSize !== undefined) {
    sanitized.accountSize = clampNum(updates.accountSize, 0, 100000000);
  }
  if (updates.currentBalance !== undefined) {
    sanitized.currentBalance = clampNum(updates.currentBalance, 0, 100000000);
  }
  if (updates.profitTarget !== undefined) {
    sanitized.profitTarget = clampNum(updates.profitTarget, 0, 10000000);
  }
  if (updates.maxDrawdown !== undefined) {
    sanitized.maxDrawdown = clampNum(updates.maxDrawdown, 0, 10000000);
  }
  if (updates.profitSplitPct !== undefined) {
    sanitized.profitSplitPct = clampNum(updates.profitSplitPct, 0, 100);
  }
  if (updates.payoutWindowDate !== undefined) {
    sanitized.payoutWindowDate = clampString(updates.payoutWindowDate, 32, '');
  }
  if (updates.showInShowcase !== undefined) {
    sanitized.showInShowcase = Boolean(updates.showInShowcase);
  }
  if (updates.accentTag !== undefined) sanitized.accentTag = updates.accentTag;
  if (updates.notes !== undefined) sanitized.notes = clampString(updates.notes, 400, '');

  try {
    await updateDoc(doc(db, 'users', uid, 'accounts', accountId), sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAccountDoc(uid: string, accountId: string): Promise<void> {
  const path = `users/${uid}/accounts/${accountId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'accounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createEntryDoc(
  uid: string,
  input: Omit<CashflowEntry, 'id' | 'ownerId'>
): Promise<string> {
  const id = makeSafeId('ent');
  const path = `users/${uid}/entries/${id}`;
  const safeDate = DATE_REGEX.test(input.entryDate)
    ? input.entryDate
    : new Date().toISOString().slice(0, 10);

  const payload = {
    ownerId: uid,
    accountId: SAFE_ID_REGEX.test(input.accountId) ? input.accountId.slice(0, 128) : 'general',
    accountName: clampString(input.accountName, 100, 'General Trading'),
    firm: clampString(input.firm, 60, 'General'),
    type: input.type === 'payout' ? 'payout' : 'spend',
    category: ALL_CATEGORIES.includes(input.category) ? input.category : 'Challenge Fee',
    title: clampString(input.title, 120, 'Cashflow Entry'),
    amount: clampNum(input.amount, 0.01, 10000000),
    status: input.status === 'pending' ? 'pending' : 'completed',
    entryDate: safeDate,
    notes: clampString(input.notes, 400, ''),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', uid, 'entries', id), payload);
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateEntryDoc(
  uid: string,
  entryId: string,
  updates: Partial<Omit<CashflowEntry, 'id' | 'ownerId'>>
): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  const sanitized: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };
  if (updates.accountId !== undefined && SAFE_ID_REGEX.test(updates.accountId)) {
    sanitized.accountId = updates.accountId.slice(0, 128);
  }
  if (updates.accountName !== undefined) {
    sanitized.accountName = clampString(updates.accountName, 100, 'General');
  }
  if (updates.firm !== undefined) sanitized.firm = clampString(updates.firm, 60, 'General');
  if (updates.type !== undefined) sanitized.type = updates.type;
  if (updates.category !== undefined) sanitized.category = updates.category;
  if (updates.title !== undefined) sanitized.title = clampString(updates.title, 120, 'Entry');
  if (updates.amount !== undefined) sanitized.amount = clampNum(updates.amount, 0.01, 10000000);
  if (updates.status !== undefined) sanitized.status = updates.status;
  if (updates.entryDate !== undefined && DATE_REGEX.test(updates.entryDate)) {
    sanitized.entryDate = updates.entryDate;
  }
  if (updates.notes !== undefined) sanitized.notes = clampString(updates.notes, 400, '');

  try {
    await updateDoc(doc(db, 'users', uid, 'entries', entryId), sanitized);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteEntryDoc(uid: string, entryId: string): Promise<void> {
  const path = `users/${uid}/entries/${entryId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'entries', entryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSamplePortfolioToCloud(
  uid: string,
  sampleAccounts: TradingAccount[],
  sampleEntries: CashflowEntry[]
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const batch = writeBatch(db);
    const idMap = new Map<string, string>();
    // Seed up to 5 accounts & 5 entries (<= 10 docs total per quota guidelines)
    const accountsToSeed = sampleAccounts.slice(0, 4);
    for (const acc of accountsToSeed) {
      const newId = makeSafeId('acc');
      idMap.set(acc.id, newId);
      const ref = doc(db, 'users', uid, 'accounts', newId);
      batch.set(ref, {
        ownerId: uid,
        name: acc.name,
        firm: acc.firm,
        accountType: acc.accountType,
        stage: acc.stage,
        accountSize: acc.accountSize,
        currentBalance: acc.currentBalance,
        profitTarget: acc.profitTarget,
        maxDrawdown: acc.maxDrawdown,
        profitSplitPct: acc.profitSplitPct,
        payoutWindowDate: acc.payoutWindowDate,
        showInShowcase: acc.showInShowcase,
        accentTag: acc.accentTag,
        notes: acc.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    const entriesToSeed = sampleEntries
      .filter((e) => idMap.has(e.accountId))
      .slice(0, 6);
    for (const ent of entriesToSeed) {
      const newId = makeSafeId('ent');
      const ref = doc(db, 'users', uid, 'entries', newId);
      batch.set(ref, {
        ownerId: uid,
        accountId: idMap.get(ent.accountId) || 'general',
        accountName: ent.accountName,
        firm: ent.firm,
        type: ent.type,
        category: ent.category,
        title: ent.title,
        amount: ent.amount,
        status: ent.status,
        entryDate: ent.entryDate,
        notes: ent.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'users', uid), {
      seededDemo: true,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearAllUserDataFromCloud(uid: string): Promise<void> {
  const path = `users/${uid}`;
  try {
    const entriesQuery = query(
      collection(db, 'users', uid, 'entries'),
      where('ownerId', '==', uid),
      limit(400)
    );
    const accountsQuery = query(
      collection(db, 'users', uid, 'accounts'),
      where('ownerId', '==', uid),
      limit(400)
    );

    const [entriesSnap, accountsSnap] = await Promise.all([
      getDocs(entriesQuery),
      getDocs(accountsQuery),
    ]);

    const refsToDelete = [
      ...entriesSnap.docs.map((d) => d.ref),
      ...accountsSnap.docs.map((d) => d.ref),
    ];

    // Commit in chunks under Firestore's 500-op batch cap
    const chunkSize = 400;
    for (let i = 0; i < refsToDelete.length; i += chunkSize) {
      const batch = writeBatch(db);
      for (const ref of refsToDelete.slice(i, i + chunkSize)) {
        batch.delete(ref);
      }
      await batch.commit();
    }

    await updateDoc(doc(db, 'users', uid), {
      seededDemo: false,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
