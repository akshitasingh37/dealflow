# Coredealing Firestore Security Specification

## 1. Data Invariants

1. **Private PII Isolation (`/users/{userId}`)**: User email and private account metadata are strictly readable and writable only by the authenticated owner (`request.auth.uid == userId`). No listing of `/users` is permitted.
2. **Company Ownership (`/companies/{companyId}`)**: Only the verified owner (`ownerId == request.auth.uid`) can create, update, or delete their company profile. Registered businesses cannot forge `isDemo: true` or overwrite another company's profile.
3. **Directory Query Scoping (`/companies`)**: `list` queries require authentication and explicitly check `resource.data.isPublicDirectory == true || resource.data.ownerId == request.auth.uid`.
4. **Connection Request Integrity (`/connectionRequests/{requestId}`)**:
   - Only the sender (`senderUserId == request.auth.uid`) can create a request, and initial `status` MUST be `'pending'`.
   - Only sender or target recipient (`senderUserId == uid || targetUserId == uid`) can read or list a request.
   - **Terminal State Locking**: Once `status` transitions to `'accepted'` or `'rejected'`, no further updates or deletes are permitted.
5. **Activity Log Isolation (`/activityLogs/{logId}`)**: Strictly owned and readable/listable by `ownerId == request.auth.uid`.
6. **Temporal & Volumetric Integrity**: All `createdAt` and `updatedAt` timestamps must equal `request.time`. All document IDs match `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), and every string and array enforces strict upper bounds aligned with `firebase-blueprint.json`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)

1. **Identity Spoofing on Company Create**: User `uidA` attempts `create` on `/companies/comp_uidB` with `{ ownerId: "uidB", ... }`.
2. **Shadow Field Injection**: User `uidA` includes ghost field `{ isVerifiedAdmin: true }` on `/companies/comp_uidA` create or update.
3. **PII Cross-Read**: User `uidA` attempts `get` on `/users/uidB`.
4. **Unverified Email Write**: User with `email_verified: false` attempts `create` on `/companies/comp_unverified`.
5. **ID Poisoning**: User attempts `create` on `/companies/` with a 300-character or special-character document ID `../../admin`.
6. **Client Timestamp Forgery**: User submits `createdAt: "2020-01-01T00:00:00Z"` instead of `request.time` on `/connectionRequests/req_1`.
7. **State Shortcutting on Request Create**: Sender submits `/connectionRequests/req_2` with `status: "accepted"` on create.
8. **Terminal State Re-Open**: Recipient or sender attempts to change an already `'accepted'` connection request back to `'pending'` or `'rejected'`.
9. **Unauthorized Recipient Hijack**: Third-party `uidC` attempts `get` or `update` on a connection request between `uidA` and `uidB`.
10. **Immutable Field Mutation**: Owner attempts to modify `ownerId`, `id`, `isDemo`, or `createdAt` during a `/companies/{id}` update.
11. **Array / Payload Exhaustion**: Attacker submits 50 entries in `offerings` (max 20) or a 10,000-char `description` (max 1500).
12. **Activity Log Snooping**: User `uidA` runs `list` on `/activityLogs` without scoping to `ownerId == uidA` (rule evaluates `resource.data.ownerId == request.auth.uid`).
