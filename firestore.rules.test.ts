/**
 * VaultLine Firestore Security Rules Test Specification (Phase 0)
 * Documents the 12 adversarial "Dirty Dozen" assertions expected to return PERMISSION_DENIED
 * when executed against the Firebase Emulator Suite.
 */

export interface DirtyDozenCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; emailVerified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: DirtyDozenCase[] = [
  {
    id: 1,
    name: 'Identity Spoofing on Account Create',
    operation: 'create',
    path: '/users/attacker/accounts/acc_spoof',
    auth: { uid: 'attacker', emailVerified: true },
    payload: { ownerId: 'victim', name: 'Spoofed', firm: 'FTMO' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Cross-Tenant Read',
    operation: 'get',
    path: '/users/victim/accounts/acc_1',
    auth: { uid: 'attacker', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Unscoped Cross-User List Query',
    operation: 'list',
    path: '/users/victim/entries',
    auth: { uid: 'attacker', emailVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Unverified Email Write',
    operation: 'create',
    path: '/users/unverified/accounts/acc_1',
    auth: { uid: 'unverified', emailVerified: false },
    payload: { ownerId: 'unverified', name: 'Test', firm: 'FTMO' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow Ghost Field Injection',
    operation: 'update',
    path: '/users/user1',
    auth: { uid: 'user1', emailVerified: true },
    payload: { displayName: 'Alex', isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Path ID Poisoning',
    operation: 'create',
    path: `/users/user1/accounts/${'a'.repeat(200)}`,
    auth: { uid: 'user1', emailVerified: true },
    payload: { ownerId: 'user1', name: 'Overflow ID' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Resource Exhaustion Notes String',
    operation: 'create',
    path: '/users/user1/entries/ent_big',
    auth: { uid: 'user1', emailVerified: true },
    payload: { ownerId: 'user1', notes: 'x'.repeat(2000) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Invalid Enum Stage Injection',
    operation: 'update',
    path: '/users/user1/accounts/acc_1',
    auth: { uid: 'user1', emailVerified: true },
    payload: { stage: 'unlimited_hacked' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Client Timestamp Forgery',
    operation: 'create',
    path: '/users/user1/entries/ent_time',
    auth: { uid: 'user1', emailVerified: true },
    payload: { ownerId: 'user1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable OwnerId Mutation',
    operation: 'update',
    path: '/users/user1/entries/ent_1',
    auth: { uid: 'user1', emailVerified: true },
    payload: { ownerId: 'user2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Orphaned Entry Reference',
    operation: 'create',
    path: '/users/user1/entries/ent_orphan',
    auth: { uid: 'user1', emailVerified: true },
    payload: { ownerId: 'user1', accountId: 'acc_nonexistent', amount: 100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Value Poisoning on Amount',
    operation: 'update',
    path: '/users/user1/entries/ent_1',
    auth: { uid: 'user1', emailVerified: true },
    payload: { amount: -99999 },
    expected: 'PERMISSION_DENIED',
  },
];
