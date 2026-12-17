# Security Specification — حملة سفراء العليوات بالقطيف

## 1. Data Invariants
1. **Strict Ownership & PII Isolation**: User profiles (`users/{userId}`) and bookings (`bookings/{bookingId}`) contain PII (phone numbers, ID numbers, full names, emails). Non-admin authenticated users may ONLY read/list documents where `userId == request.auth.uid`.
2. **No Self-Assigned Privileges**: A user creating or updating their profile in `users/{userId}` can ONLY set `role: "client"` and can never modify `role` or write into `admins/{userId}`.
3. **Server-Side Temporal Integrity**: `createdAt` must equal `request.time` on create and remain immutable on update; `updatedAt` must equal `request.time` on create and update.
4. **Booking State Integrity**: Clients may create bookings ONLY with `userId == request.auth.uid`, `approved == false`, and `status == 'pending'`. Clients cannot approve their own bookings (`approved: true`), assign buses, or edit pricing/approval fields; they may only cancel a `'pending'` booking to `'cancelled'`. Only admins may approve, assign buses/rooms, or delete bookings.
5. **Notification Integrity**: Only admins may create notifications (`status`, `message`, `broadcast`) or delete them. Clients may only mark personal notifications (`userId == request.auth.uid`) as `read: true` and may NOT mutate broadcast (`userId == 'all'`) documents (instead tracking read broadcast IDs on their own `users/{uid}` document).
6. **Public Catalog vs Private Config**: `programs`, `hotels`, and `settings/siteConfig` are publicly readable for visitors without leaking PII; all operational settings (`invoiceConfig`, `sheetConfig`, `hotelRosterConfig`, `hvSheetConfig`, `busSeating`, `sheetExcluded`, `hvSheetExcluded`, `designLock`, `hrSheetMeta`, `sheetMeta`) are admin-only.
7. **ID Poisoning & Payload Size Guards**: Every document ID must match `^[a-zA-Z0-9_\-]+$` with length `<= 128`. All strings and bounded lists enforce strict `.size()` checks.

## 2. The "Dirty Dozen" Attack Payloads
1. **Role Escalation on Registration**: Client creates `/users/userA` with `{ "uid": "userA", "role": "admin", ... }`. -> **DENIED**.
2. **Ghost Field Injection (Shadow Update)**: Client creates `/users/userA` with valid fields plus `"isSuperAdmin": true`. -> **DENIED**.
3. **Cross-User PII Read / List**: Authenticated `userB` attempts `get(/users/userA)` or `list(/bookings)` without `where('userId', '==', 'userB')`. -> **DENIED**.
4. **Unverified Email Spoof Admin**: Attacker with `email: "mshjs747@gmail.com"` and `email_verified: false` tries to write `/programs/p1` or read `/bookings`. -> **DENIED**.
5. **Self-Approved Booking Create**: Client creates `/bookings/b1` with `{ "userId": "userA", "approved": true, "status": "approved", ... }`. -> **DENIED**.
6. **Booking Ownership Hijack**: Client `userB` creates `/bookings/b2` with `{ "userId": "userA", ... }`. -> **DENIED**.
7. **Client Approval Tampering on Update**: Client `userA` updates `/bookings/b1` to set `approved: true` or change `total: 1`. -> **DENIED**.
8. **Terminal State Bypass**: Client `userA` updates a `'cancelled'` or `'approved'` booking back to `'pending'`. -> **DENIED**.
9. **ID Poisoning**: Client writes `/bookings/` with ID `a_very_long_id...` (> 128 chars) or `bad/id$!`. -> **DENIED**.
10. **Client Spoofing Admin Notification**: Client `userA` attempts to create `/notifications/n1` targeting `"all"` or another user. -> **DENIED**.
11. **Mutating Broadcast Notification**: Client `userA` attempts to update `/notifications/bcast1` (`userId == "all"`) with `{ "read": true }`. -> **DENIED**.
12. **Client Reading Admin Operational Config**: Client `userA` attempts `get(/settings/invoiceConfig)` or `list(/settings)`. -> **DENIED**.
