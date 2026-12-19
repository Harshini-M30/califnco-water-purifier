# Califnco — Water Purifier E-Commerce Platform

An Android shopping app for water purifiers, dispensers, pumps, filters and spare parts, plus a live web admin panel. Both run on one Firebase backend.

| Part | Tech | Where |
|---|---|---|
| **Mobile app** (Customer · Dealer · Admin) | React Native (Expo SDK 58, Expo Router) | [`mobile/`](mobile) → Android APK (EAS Build) |
| **Admin panel + backend API** | Next.js 16 (App Router) + Tailwind CSS | [`admin/`](admin) → deployed on **Vercel** |
| **Database & Auth** | Firebase Authentication + Cloud Firestore (asia-south1) | shared by both apps |
| **Security rules** | Role-based Firestore rules | [`firestore.rules`](firestore.rules) |
| **Seed & setup scripts** | Node.js + Firebase Admin SDK | [`scripts/`](scripts) |

Everything runs on free tiers.

---

## Features

### Customer
- **Catalog of 56 products** in 6 categories: RO purifiers, UV/UF purifiers, water dispensers, pumps, filters and cartridges, spares and accessories. Includes search, category chips and price sort.
- **AI-generated product photos**, one per product name, hosted on Cloudinary. Tap any photo to zoom with pinch-to-zoom.
- **Cart**, with free delivery above ₹999.
- **Checkout with a map address picker.** Uses OpenStreetMap: drag the pin, search a place, or use GPS. The address is filled in automatically from the pin location.
- **Razorpay payment (test mode)**, with the payment signature verified on the server.
- **Order history and live tracking:** placed → confirmed → shipped → delivered.
- **Service booking:** installation, repair, filter change, AMC or water test, with a date and time slot. Status updates live.
- **Profile**, a **referral system** (the friend gets ₹100 off their first order), and **dark mode** (system / light / dark).
- **Notifications:** push (FCM via Expo), SMS (TextBee), email (EmailJS), and an in-app notification feed.

### Dealer
- **Separate registration** with role `dealer`. The account stays *pending* until an admin approves it, and the app unlocks the moment approval happens.
- Sees the **same catalogue at wholesale prices** (about 28% below retail), with a **minimum bulk quantity** per product.
- Bulk orders get free delivery and are listed in the dealer's own **order history**.

### Admin
- **Web admin panel (Vercel):**
  - Live dashboard.
  - Orders table where new orders **appear without a page refresh** (toast + sound + highlighted row).
  - Order detail drawer with status changes.
  - **Approve or reject dealers.**
  - **Service desk:** assign a technician, then move the job to in progress and completed.
  - **Products:** add a product with a photo, or edit its name, prices, stock, description and visibility. The app updates live.
  - Users list.
- **Search box on every panel page** (Ctrl+K): type an order ID, product, dealer, user or phone number and press Enter to open it.
- **Admin sign-up** with the private access code. New order emails go to the registered admins.
- **Admin role inside the mobile app:** live orders, dealer approvals and service desk.

---

## Architecture

```
┌──────────────────────┐        realtime listeners        ┌───────────────────────┐
│ Mobile app (Expo)    │◄────────────────────────────────►│  Cloud Firestore      │
│ customer/dealer/admin│                                   │  (role-based rules)   │
└─────────┬────────────┘                                   └──────────▲────────────┘
          │ Firebase ID token                                         │ Admin SDK
          ▼                                                           │
┌──────────────────────────────────────────────┐                      │
│ Vercel: Next.js API routes (trusted backend) │──────────────────────┘
│  /api/orders            price cart + Razorpay order                 │
│  /api/payments/verify   HMAC signature check → mark paid → notify   │
│  /api/payments/check    asks Razorpay if an interrupted order paid  │
│  /api/service           book service visit                          │
│  /api/admin/*           order status · dealer approval · service    │
└───────┬──────────────┬──────────────┬────────────────┬──────────────┘
        ▼              ▼              ▼                ▼
   Razorpay API   Expo Push→FCM   TextBee SMS     EmailJS email
```

Key design decisions:

- **The client never sets prices or payment status.** Orders are created by `/api/orders`, which re-reads the prices from Firestore and uses wholesale prices for approved dealers. They are marked paid only after `/api/payments/verify` checks Razorpay's `HMAC_SHA256(order_id|payment_id, secret)`, or after `/api/payments/check` finds the captured payment through the Razorpay API. The Firestore rules block every client write to `orders`, `payments` and `serviceBookings`.
- **The client can't change its own role.** At sign-up a user can only be a `customer`, or a `dealer` with status `pending`. Only the server can approve a dealer. Admin accounts are created only on the server: by [`scripts/create-admin.js`](scripts/create-admin.js), or from the sign-up screen of the app or the web panel with the private access code (`ADMIN_SIGNUP_CODE`).
- **The order ID is the Firestore document ID** (e.g. `CAL-261219-4821`), so the app, the admin panel and the Firestore console all show the same ID.
- **Secrets stay on the server:** the Razorpay secret, the Firebase service account, the TextBee key and the EmailJS keys exist only as Vercel environment variables. The app contains only the public Firebase web config.

### Firestore collections

| Collection | Written by | Purpose |
|---|---|---|
| `users/{uid}` | sign-up (customer/dealer), server | profile, role, `dealerStatus`, push token, referral code, saved address |
| `dealers/{uid}` | sign-up, server (approval) | dealer application and approval history |
| `products/{id}` | seed script, admin | catalogue with `price`, `wholesalePrice`, `minDealerQty`, `stock`, `imageUrl` |
| `orders/{orderNumber}` | server only | line items, totals, address with lat/lng, `orderStatus`, `paymentStatus`, Razorpay IDs, status history |
| `payments/{razorpayOrderId}` | server only | payment record and verification status |
| `serviceBookings/{id}` | server only | service requests and the service desk workflow |
| `notifications/{id}` | server only | in-app notification feed |

### Free tools used

| Need | Tool | Why |
|---|---|---|
| Auth + DB | Firebase Auth + Firestore (Spark plan) | free, realtime |
| Backend | Vercel serverless functions (Next.js route handlers) | Cloud Functions require the paid Blaze plan |
| Push | Expo Push Service → FCM v1 | free; uses Firebase Cloud Messaging on Android |
| Images | FLUX.1-schnell on Cloudflare Workers AI (generation) + Cloudinary (hosting) | Hugging Face Inference now needs paid credits; Cloudflare has a free daily allowance. Firebase Storage is not free |
| Payments | Razorpay Test Mode | no KYC needed |
| Maps | Leaflet + OpenStreetMap tiles + Nominatim | no API key or credit card |
| SMS / Email | TextBee (Android SMS gateway) / EmailJS | free |

---

## Running locally

### 1. Secrets (not committed)
Create these files from your own keys. They are all ignored by git (see [`.gitignore`](.gitignore)):

**`admin/.env.local`**
```
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=califnco-water-purifier-c60e2.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=califnco-water-purifier-c60e2
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=califnco-water-purifier-c60e2.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=...
NEXT_PUBLIC_FIREBASE_APP_ID=...
FIREBASE_SERVICE_ACCOUNT=<base64 of service-account JSON>
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
TEXTBEE_API_KEY=...
TEXTBEE_DEVICE_ID=...
EMAILJS_SERVICE_ID=...
EMAILJS_CUSTOMER_TEMPLATE_ID=...
EMAILJS_ADMIN_TEMPLATE_ID=...
EMAILJS_PUBLIC_KEY=...
EMAILJS_PRIVATE_KEY=...        # needed for server-side requests (EmailJS > Account > Security)
ADMIN_SIGNUP_CODE=...          # private code required to create an admin account (app or web panel)
NEXT_PUBLIC_DEMO_EMAIL=...     # optional: demo login shown publicly on the admin sign-in page
NEXT_PUBLIC_DEMO_PASSWORD=...  # optional: remove both to hide it
NEXT_PUBLIC_DEMO_ACCESS_CODE=... # optional: also shows the admin access code in that box
ADMIN_EMAIL=admin@califnco.com  # gets order emails only while no other admin has signed up
```

**`mobile/.env`**
```
EXPO_PUBLIC_FIREBASE_API_KEY=...   (same Firebase web config, EXPO_PUBLIC_ prefix)
...
EXPO_PUBLIC_API_URL=https://<your-vercel-app>.vercel.app
```

### 2. Admin panel + API
```bash
cd admin
npm install
npm run dev          # http://localhost:3000
```

### 3. Mobile app
```bash
cd mobile
npm install
npx expo start       # scan with Expo Go, or use the installed APK
npx eas-cli build -p android --profile preview   # builds the installable APK
```

### 4. One-time setup scripts
These need the root `.env` file and `serviceAccount.json`.
```bash
cd scripts && npm install
node create-admin.js            # creates admin@califnco.com with role "admin"
node live-check.js              # smoke test of the deployed backend (cleans up after itself)
node seed-products.js           # 56 products + AI images → Cloudinary → Firestore
firebase deploy --only firestore:rules
```

---

## Testing payments (Razorpay test mode)

| Method | Details |
|---|---|
| Card | any card from [Razorpay test cards](https://razorpay.com/docs/payments/payments/test-card-details/) · any future expiry · any CVV |
| UPI | `success@razorpay` |
| Netbanking | choose any bank, then click **Success** |

---

## Project structure

```
├── mobile/                 React Native (Expo) app
│   └── src/
│       ├── app/            Expo Router screens
│       │   ├── (auth)/     login, register (customer / dealer)
│       │   ├── shop/       customer & dealer tabs: catalog, cart, orders, service, profile
│       │   ├── admin/      admin tabs: live orders, dealers, service desk
│       │   ├── product/    product detail with zoom
│       │   ├── order/      order tracking
│       │   └── checkout.js map address + Razorpay
│       ├── components/     UI kit, MapPicker, RazorpayCheckout, ImageLightbox …
│       ├── context/        Auth, Theme (dark mode), Products, Cart
│       └── lib/            firebase, api client, push notifications, hooks
├── admin/                  Next.js admin panel + backend API
│   └── src/
│       ├── app/(panel)/    dashboard, orders, dealers, service, products, users
│       ├── app/api/        trusted backend routes
│       └── lib/server/     firebase-admin, razorpay, pricing, notifications
├── scripts/                seed catalogue, create admin
├── firestore.rules         role-based security rules
└── firebase.json
```
