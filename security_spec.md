# VaultLine Security Specification (Phase 0)

## 1. Data Invariants
1. **Strict Ownership Isolation**: Every `/users/{userId}`, `/users/{userId}/accounts/{accountId}`, and `/users/{userId}/entries/{entryId}` document belongs strictly to `userId == request.auth.uid` and `data.ownerId == request.auth.uid`.
2. **Verified Email Requirement**: All create, update, and delete writes require `request.auth.token.email_verified == true`.
3. **Parent Master Gate**: Subcollection creates/updates under `/users/{userId}/accounts` and `/users/{userId}/entries` require the parent `/users/{userId}` document to exist (`exists(...)`).
4. **Relational Account Consistency**: Every `CashflowEntry` must reference either `'general'` or an account that exists (`existsAfter`) under `/users/{userId}/accounts/{accountId}`.
5. **Immutable Audit Fields & Server Timestamps**: `ownerId` and `createdAt` are immutable after creation; `createdAt == request.time` on create and `updatedAt == request.time` on update.
6. **Strict Schema & Bounds**: Every string field enforces `.size()` limits, every enum field validates against an explicit allowlist, every ID matches `^[a-zA-Z0-9_-]+$` (`<= 128`), and no undeclared shadow keys are permitted.

## 2. The Dirty Dozen Adversarial Payloads
1. **Identity Spoofing on Create**: Setting `ownerId: "victim_uid"` under `/users/{attackerUid}/accounts/acc_1`.
2. **Cross-Tenant Read**: Attempting `get` on `/users/victim_uid/accounts/acc_1` as `attacker_uid`.
3. **Unscoped List Query**: Listing `/users/victim_uid/entries` or listing without matching `ownerId == request.auth.uid`.
4. **Unverified Email Write**: Creating an account when `request.auth.token.email_verified == false`.
5. **Shadow Ghost Field Injection**: Adding `isAdmin: true` or `isVerified: true` to a `UserProfile` or `TradingAccount` create/update payload.
6. **Path ID Poisoning**: Creating `/users/{uid}/accounts/{1500_char_junk_id}` or an ID containing spaces/symbols.
7. **Resource Exhaustion String**: Passing a 10KB string into `notes` (max 400) or `name` (max 100).
8. **Invalid Enum Injection**: Setting `stage: "hacked"` or `category: "Wire Fraud"`.
9. **Client Timestamp Forgery**: Providing a client-side past `createdAt` or `updatedAt` instead of `request.time`.
10. **Immutable Field Mutation**: Updating `createdAt` or `ownerId` on an existing `CashflowEntry`.
11. **Orphaned Entry Creation**: Creating a `CashflowEntry` with `accountId: "acc_does_not_exist"`.
12. **Negative / Value Poisoning**: Updating `amount: -5000` or `amount: "ten thousand"` on a `CashflowEntry`.
