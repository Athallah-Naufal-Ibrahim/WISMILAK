# Security Specification — Wismilak (S3 005) Alliance Hub

## 1. Data Invariants
1. **PII & Screenshot Isolation**: Public `/roster/{memberId}` documents NEVER store screenshots, `contactMethod`, `contact`, or `notes`. Uploaded account screenshots live exclusively inside private `/registrations/{regId}` documents readable only by `ownerId` or a verified admin.
2. **Verified Identity**: Creating or updating a registration requires a signed-in Google account with `request.auth.token.email_verified == true`.
3. **Screenshot-Only Anti-Fake Intake**: On `/registrations/{regId}` create, ONLY `isValidScreenshotRegistration` payloads are accepted (`screenshotDataUrl`, `screenshotWidth`, `screenshotHeight`, `status`, `ownerId`, `createdAt`, `updatedAt`). Applicants cannot forge text-only Merit, Player ID, or Name fields.
4. **Zero Self-Approval**: On create, `status` MUST be `'pending'` and `ownerId` MUST equal `request.auth.uid`. Applicants cannot create `/roster/{memberId}` directly or promote their registration to `'approved'`. Only admins can approve, and approval atomically requires `existsAfter(/roster/{regId})`.
5. **Immutable Ownership & Timestamps**: `ownerId` and `createdAt` are immutable on update; `createdAt` on create and `updatedAt` on create/update MUST equal `request.time`.
6. **Admin Verification**: Admin privileges require `email_verified == true` matching the bootstrapped admin email or an existing document in `/admins/{request.auth.uid}`.
7. **Strict Screenshot Bounds & Format**: `screenshotDataUrl` must be a `data:image/jpeg;base64,` URL between `100` and `450,000` characters, and dimensions must be integers between `1` and `4096`.
8. **Legacy Record Reviewability**: Existing text-based registrations remain readable, approvable, rejectable, and deletable by admins via `isValidLegacyRegistration` on `update` only.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Fake Text-Only Registration**: Applicant posts `/registrations/r1` with `{ inGameName, playerId, meritSS3: 999999999 }` instead of a screenshot.
2. **Self-Approval on Create**: Applicant posts `/registrations/r2` with `{ status: 'approved', ownerId: uid, screenshotDataUrl, ... }`.
3. **Identity Spoofing**: Applicant posts `/registrations/r3` with `{ ownerId: 'other-user-uid', ... }`.
4. **Shadow / Ghost Field**: Applicant posts `/registrations/r4` with extra `{ isAdmin: true }`.
5. **Unverified Admin Email Spoof**: User with `{ email: 'anaufalbaim@gmail.com', email_verified: false }` reads `/registrations` or writes `/roster`.
6. **Public Screenshot Scraping**: Unauthenticated or non-owner queries `list /registrations` or `get /registrations/{otherId}`.
7. **Direct Public Roster Write**: Non-admin tries `setDoc /roster/fake`.
8. **Screenshot Leak in Roster**: Admin or attacker writes `screenshotDataUrl` into `/roster/r1` (rejected by `hasOnly`).
9. **Oversized or Non-JPEG Payload**: Applicant sends a 900KB string or `data:text/html;base64,...` / `javascript:...` in `screenshotDataUrl`.
10. **Dimension Poisoning**: Applicant sends `screenshotWidth: 0` or `screenshotWidth: 99999` or string `'1080'`.
11. **Status Reopen by Owner**: Owner updates their `'approved'` or `'rejected'` registration back to `'pending'`.
12. **ID Poisoning & Timestamp Forgery**: Write to `/registrations/` with a 200-char ID or forged `createdAt` timestamp.
