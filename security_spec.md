# Security Specification — Maison Solaire

## 1. Data Invariants
- `users/{uid}` and `users/{uid}/addresses/{addressId}` contain PII (email, phone, street address) and are strictly isolated to the owning user (`request.auth.uid == uid`) or a verified admin.
- `staffRoles/{uid}` is the sole database source of truth for RBAC roles (`employe`, `gerant`, `livreur`, `admin`), writable exclusively by a verified admin.
- `orders/{orderId}` can only be created by a verified signed-in user with `incoming().userId == request.auth.uid`, initial status `'received'`, and server timestamp `request.time`.
- `orders/{orderId}` status transitions are terminal-locked once `'delivered'` or `'cancelled'` (except verified admin override).
- `orders/{orderId}` `list` queries enforce `isStaff() || resource.data.userId == request.auth.uid`.
- `promotions/{promoCode}` allows single-document `get` for code validation, while `list` is restricted to `isManager()`.
- `auditLogs/{logId}` are append-only by staff and immutable thereafter (no update, no delete).
- `reviews/{reviewId}` require an existing delivered order owned by `request.auth.uid`.
- Bootstrap admin email (`amourmerveillesgrassa@gmail.com`) is accepted ONLY when `request.auth.token.email_verified == true`.

## 2. The "Dirty Dozen" Malicious Payloads
1. **Unverified Admin Spoof**: `auth = { email: "amourmerveillesgrassa@gmail.com", email_verified: false }` trying to read `/users/other` -> DENIED.
2. **Self-Role Escalation**: Client writing `{ role: "admin" }` into `/staffRoles/{uid}` -> DENIED.
3. **Shadow Field Injection on Order Create**: Valid order plus `{ isVerified: true, adminNote: "hack" }` -> DENIED by `hasOnly`.
4. **Order Owner Spoofing**: User A creating `/orders/o1` with `{ userId: "userB" }` -> DENIED.
5. **Initial Status Bypass**: Creating `/orders/o1` with `{ status: "delivered" }` -> DENIED.
6. **Client Timestamp Forgery**: Creating `/orders/o1` with arbitrary `createdAt` != `request.time` -> DENIED.
7. **ID Poisoning**: Creating `/orders/` with 200-character ID or invalid chars (`$%`) -> DENIED by `isValidId`.
8. **PII Cross-Read**: Authenticated User A reading `/users/userB` or `/users/userB/addresses/a1` -> DENIED.
9. **Blanket Orders Scrape**: Authenticated User A listing `/orders` without `where('userId', '==', uid)` -> DENIED.
10. **Terminal State Mutation**: Modifying an order already marked `'delivered'` or `'cancelled'` as a client or employee -> DENIED.
11. **Value Poisoning on Update**: Updating `status` to a 500KB string or invalid enum -> DENIED by `isValidOrder`.
12. **Audit Log Tampering**: Staff trying to update or delete an entry in `/auditLogs/{logId}` -> DENIED.
