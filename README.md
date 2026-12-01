# Organic Veg Box — Full-Stack Web Application

Fresh, seasonal, and transparently sourced vegetable delivery web application for **Organic Veg Box** (Dehradun, Uttarakhand, India).

---

## Technology Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Node.js + Express (`server.ts`)
- **Authentication:** Firebase Authentication (Email/Password + Google Sign-In, email verification, password reset)
- **Database:** Firebase Cloud Firestore (`ai-studio-bf928dbb-2c37-4477-a46f-647c49a66f02`)
- **Server Token Verification:** `firebase-admin/auth` (`verifyIdToken`)

---

## Firebase Configuration

- **Firebase Project ID:** `gen-lang-client-0133904161`
- **Firestore Database ID:** `ai-studio-bf928dbb-2c37-4477-a46f-647c49a66f02`
- **Client Configuration:** Stored in `firebase-applet-config.json`
- **Security Rules:** Defined in `firestore.rules` and verified with `@firebase/eslint-plugin-security-rules`.

### Required Firebase Console Steps (One-Time)
1. **Enable Email/Password Sign-In:** In Firebase Console → **Authentication → Sign-in method**, enable **Email/Password** (Google Sign-In is enabled by default).
2. **Authorized Domains:** In Firebase Console → **Authentication → Settings → Authorized domains**, ensure your deployed Cloud Run domain (`*.run.app`) is listed.

---

## Owner / Admin Account Activation

- **Designated Owner Email:** `nisha.0251mba343@dgu.ac.in`
- **No passwords are hardcoded or stored in Firestore.**
- **Activation Flow:**
  1. Navigate to `/admin-setup`.
  2. Either register a private password using **First-Time Password Setup** (`nisha.0251mba343@dgu.ac.in`) or click **Sign In with Google** using that email.
  3. If using Email/Password, open the verification link sent to your inbox and click **Refresh Verification Status**.
  4. Click **Activate Owner Admin Access**. The backend verifies your Firebase ID token, creates `/admins/{uid}` and `/adminBootstrap/state` atomically, and permanently locks bootstrap.
  5. Open `/admin` and click **Initialize Firestore Data** to populate the editable demo catalogue, categories, weekly box (₹499 proposed estimate), monthly plan placeholder, and unit economics assumptions.

---

## Database Collections (`firebase-blueprint.json`)

- `users/{userId}` — Customer and admin profiles (no passwords stored)
- `admins/{userId}` — Verified owner administrator registry
- `adminBootstrap/state` — One-time owner bootstrap lock
- `categories/{categoryId}` — Product categories
- `products/{productId}` — Catalogue items and Weekly Vegetable Box
- `deliveryAddresses/{addressId}` — Customer-owned saved delivery addresses
- `orders/{orderId}` — Customer orders with server-recalculated totals and idempotency keys
- `subscriptionPlans/{planId}` — Weekly and monthly subscription plans
- `subscriptions/{subscriptionId}` — Customer subscriptions
- `deliveryRecords/{recordId}` — Delivery fulfillment records
- `contactMessages/{messageId}` — Contact page enquiries
- `businessSettings/public` — Publicly readable storefront settings editable by admin
- `businessSettings/financial` — Admin-only unit economics assumptions
- `expenses/{expenseId}` — Admin-only operating expense entries
- `auditLogs/{logId}` — Admin action log

---

## Environment Variables (`.env.example`)

- `PORT` — Server listening port (defaults to `3000`)
- `APP_URL` — Public application URL (injected by Google AI Studio / Cloud Run)
- `GEMINI_API_KEY` — Optional server-side Gemini API key

---

## Local Development & Production Build

```bash
# Install dependencies
npm install

# Run full-stack development server (Express + Vite on port 3000)
npm run dev

# Type-check
npm run lint

# Build frontend and server bundle for production
npm run build

# Start production server
npm start
```

---

## Security Architecture

- Default-deny catch-all in `firestore.rules` (`allow read, write: if false`).
- Strict PII isolation (`users`, `orders`, `deliveryAddresses`, `subscriptions`, `contactMessages`, `expenses`, `businessSettings/financial`).
- Customers cannot elevate their `role` to `admin` or alter order totals/statuses.
- `/api/orders/create` verifies the caller's Firebase ID token, reads current Firestore product prices and availability, enforces minimum order amount, checks for duplicate `idempotencyKey`, and recalculates `subtotal`, `deliveryFee`, and `totalAmount` on the server.
- Sliding-window rate limiting on `/api/orders/*`, `/api/subscriptions/*`, and `/api/admin/*`.

---

## Data Export & Backups

- Authenticated CSV exports are available in **Admin Dashboard → CSV Exports & Backup** (`/api/admin/export/customers`, `orders`, `products`, `subscriptions`, `financial`).
- **Important:** CSV exports are tabular snapshots, not a complete Firestore backup. Use `gcloud firestore export gs://<your-bucket>` or Firebase Console scheduled backups for full database recovery.
