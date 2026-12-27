# Security Specification — Wismilak (S3 005) Alliance Hub

## 1. Data Invariants
1. **PII Isolation**: Public `/roster/{memberId}` documents NEVER store `contactMethod`, `contact`, or `notes`. Contact PII lives exclusively inside `/registrations/{regId}` and is readable only by the submitting `ownerId` or a verified admin.
2. **Verified Identity**: Creating or editing a registration requires a signed-in Google account with `request.auth.token.email_verified == true`.
3. **Zero Self-Approval**: On `/registrations/{regId}` create, `status` MUST be `'pending'` and `ownerId` MUST equal `request.auth.uid`. Applicants cannot create `/roster/{memberId}` directly or promote their registration to `'approved'`.
4. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` are immutable on update; `createdAt` on create and `updatedAt` on create/update MUST equal `request.time`.
5. **Admin Verification**: Admin privileges require `email_verified == true` matching the bootstrapped admin email or an existing document in `/admins/{request.auth.uid}`.
6. **Strict Keys & Types**: Every create/update validates required and allowed keys (`hasAll` / `hasOnly`), string length limits, non-negative integer merits (`<= 1,000,000,000`), numeric `playerId` regex (`^[0-9]+$`), and document ID regex (`^[a-zA-Z0-9_\-]+$`).

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Self-Approval on Create**: Applicant posts `/registrations/r1` with `{ status: 'approved', ownerId: uid, ... }`.
2. **Identity Spoofing**: Applicant posts `/registrations/r2` with `{ ownerId: 'other-user-uid', status: 'pending', ... }`.
3. **Shadow / Ghost Field**: Applicant posts `/registrations/r3` with extra `{ isAdmin: true }`.
4. **Unverified Admin Email Spoof**: User with `{ email: 'anaufalbaim@gmail.com', email_verified: false }` tries to read `/registrations` or write `/roster`.
5. **Public PII Scraping**: Unauthenticated or non-owner user queries `list /registrations` or `get /registrations/{otherId}`.
6. **Direct Public Roster Write**: Non-admin user tries `setDoc /roster/fake` directly.
7. **PII Leak in Roster**: Admin or attacker writes `contact: '+628123'` into `/roster/r1` (rejected by `hasOnly`).
8. **Status Skip / Reopen by Owner**: Owner updates their own `'approved'` registration back to `'pending'` or to `'approved'`.
9. **Merit Poisoning**: Applicant sends `meritSS1: -5000` or `meritSS1: '999999999'` (string instead of int) or `meritSS1: 999999999999`.
10. **ID Poisoning**: Write to `/registrations/` with a 200-character or special-character document ID containing `$` or spaces.
11. **Timestamp Forgery**: Client sends `createdAt: new Date('2020-01-01')` instead of `serverTimestamp()`.
12. **Player ID / Contact Overflow**: Applicant sends 5,000-character `contact` or non-numeric `playerId: 'abc<script>'`.
