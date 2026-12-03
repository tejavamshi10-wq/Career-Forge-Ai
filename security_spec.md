# CareerForge AI Firestore Security Specification

## 1. Data Invariants
1. **Strict Owner Isolation**: Every workspace, private profile record, and deep research report under `/users/{userId}/...` belongs solely to `request.auth.uid == userId` with verified email (`request.auth.token.email_verified == true`).
2. **PII Split Isolation**: User email addresses are stored exclusively under `/users/{userId}/private/account`, never in shared or public collections.
3. **Immutable Ownership & Creation Timestamps**: `uid`, `ownerUid`, and `createdAt` must match `request.auth.uid` and `request.time` on creation and remain strictly unchanged on updates (`updatedAt == request.time`).
4. **Terminal State Locking**: Once a `DeepResearchReportDoc` reaches `status == "completed"` or `status == "failed"`, its status and body cannot be modified further.
5. **Strict Key & Size Enforcement**: All document creations enforce exact required/allowed keys (`hasAll` + `hasOnly`), all updates use explicit action allowlists (`affectedKeys().hasOnly(...)`), and every string, list, and path ID enforces bounded `.size()` limits.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Unauthenticated read**: `GET /users/u1/workspaces/primary` with `auth = null`.
2. **Cross-user read**: `GET /users/u2/workspaces/primary` signed in as `u1`.
3. **Unverified email write**: `CREATE /users/u1/workspaces/primary` with `email_verified = false`.
4. **Owner spoofing on create**: `CREATE /users/u1/workspaces/primary` with `ownerUid = "u2"`.
5. **Shadow ghost field injection**: `CREATE /users/u1/private/account` adding `"isAdmin": true`.
6. **Oversized path ID poisoning**: `CREATE /users/u1/workspaces/${"x".repeat(200)}` (blocked by `isValidId`).
7. **Invalid path characters**: `CREATE /users/u1/workspaces/bad$id` (blocked by regex).
8. **Fake client timestamp**: `CREATE /users/u1/workspaces/primary` with `createdAt` not equal to `request.time`.
9. **Owner reassignment on update**: `UPDATE /users/u1/workspaces/primary` changing `ownerUid`.
10. **String exhaustion attack**: `CREATE /users/u1/workspaces/primary` with `targetRole` > 120 chars.
11. **Terminal state mutation**: `UPDATE /users/u1/researchReports/r1` when `existing.status == "completed"`.
12. **Unconstrained array poisoning**: `CREATE /users/u1/researchReports/r1` with `citations.size() > 40`.
