# Security Specification: Organic Veg Box Firestore Rules

## 1. Data Invariants
1. **Owner/Admin Isolation**: Only a verified account (`email_verified == true`) with an entry in `/admins/{uid}` (bootstrapped once by `nisha.0251mba343@dgu.ac.in` when `/adminBootstrap/state` does not yet exist) can access admin management collections (`/businessSettings/financial`, `/expenses`, `/auditLogs`), modify products/categories/plans, or read/update other customers' orders, subscriptions, or contact messages.
2. **Self-Role Escalation Prevention**: Customers creating `/users/{userId}` MUST set `role == 'customer'` and `isActive == true`, and can never change `role` or `isActive` on update.
3. **PII Isolation**: `/users/{uid}`, `/deliveryAddresses/{id}`, `/orders/{id}`, `/subscriptions/{id}`, `/deliveryRecords/{id}`, and `/contactMessages/{id}` never permit blanket `isSignedIn()` reads or list queries. Every `list` rule evaluates `resource.data.userId == request.auth.uid || isAdmin()`.
4. **Temporal & Immutable Integrity**: All `createdAt` and `updatedAt` timestamps must match `request.time`. Ownership fields (`uid`, `userId`, `createdAt`, `orderCode`) are immutable on update.
5. **Terminal State Locking**: Cancelled or Delivered orders and Cancelled subscriptions cannot be modified by customers.

## 2. Dirty Dozen Attack Payloads (All Expected: PERMISSION_DENIED)
1. **Privilege Escalation on User Create**: Customer creates `/users/cust1` with `role: 'admin'`.
2. **Privilege Escalation on User Update**: Customer updates `/users/cust1` changing `role` to `'admin'` or `isActive` to `false`.
3. **Unverified Admin Spoof**: Unauthenticated or unverified (`email_verified: false`) user with email `nisha.0251mba343@dgu.ac.in` attempts to create `/admins/attacker` or read `/expenses/exp1`.
4. **Bootstrap Re-Claim Attack**: Attacker tries to overwrite `/adminBootstrap/state` after owner activation.
5. **Cross-Customer Order Read/List**: Customer A attempts `get` or `list` on `/orders` belonging to Customer B.
6. **Shadow Field Injection on Order**: Customer A creates an order with an extra ghost field `discountOverride: 999`.
7. **Order Price / Status Tampering on Update**: Customer A updates an existing order to change `totalAmount: 1` or `status: 'Delivered'`.
8. **Product Manipulation by Customer**: Customer A creates, updates, or deletes a document in `/products`.
9. **Financial Data Leak**: Customer A attempts to read `/businessSettings/financial` or list `/expenses`.
10. **ID Poisoning**: Attacker creates `/deliveryAddresses/` with a 1500-character ID or invalid characters (`../hack`).
11. **Contact Message Status Spoof**: Customer submits a contact message with `status: 'Resolved'`.
12. **Client-Forged Timestamp**: Customer creates a delivery address with `createdAt` set to a past date instead of `request.time`.
