# Family Cart — Shared Family Grocery List (React PWA + Firebase)

A mobile-first shared grocery list app built with **React + TypeScript + Vite + Firebase (Auth, Cloud Firestore, Hosting)** that installs directly to iPhone and Android home screens—no App Store or Play Store publishing required.

## Features
- **Real-time shared lists**: Create one or more lists and invite family via a 6-character code or one-tap link (`?join=CODE`).
- **Grocery-store offline support**: Uses Cloud Firestore persistent local cache + a PWA service worker so checking off items works even with zero cell signal inside a store and syncs automatically when back online.
- **Store names & filtering**: Assign items to stores (defaults like Trader Joe's, Costco, Whole Foods, Target plus any custom stores you add) and filter your list to a single store while shopping.
- **Automatic item expiration**: Set a list-wide default or per-item expiration (`1d`, `3d`, `7d`, `14d`, `30d`, or `Never`). Expired items disappear immediately on the client and are purged automatically on the backend via Firestore TTL (`items.expiresAt`).
- **7-day audit history**: Every add, check-off, uncheck, edit, and delete is logged atomically with who did it and when. Entries automatically expire after 7 days via Firestore TTL (`auditEvents.expiresAt`).
- **Smart aisle grouping**: Auto-categorizes common groceries (Produce, Dairy & Eggs, Bakery, Pantry, etc.) with optional manual override and flat/aisle toggle.
- **Built-in Demo Mode**: Try the full UI locally (including switching between simulated family members) before connecting Firebase.

---

## 1. Run Locally

Make sure Node.js (v20+) is installed (`brew install node` on macOS):

```bash
npm install
npm run dev
```

Open the local URL shown in your terminal. Without a `.env.local` file, the app lets you launch **Interactive Demo Mode** right away.

---

## 2. Connect Your Firebase Project (Free Spark Plan)

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project (e.g., `family-cart`).
2. **Enable Google Sign-In**:
   - Go to **Build -> Authentication -> Get started -> Sign-in method -> Google -> Enable**, pick a support email, and save.
3. **Create Firestore Database**:
   - Go to **Build -> Firestore Database -> Create database -> Start in production mode** (we'll deploy `firestore.rules` next).
4. **Register a Web App**:
   - Click the Web (`</>`) icon in Project Overview, name it `Family Cart`, and copy the config values.
5. **Add your credentials locally**:
   ```bash
   cp .env.example .env.local
   ```
   Fill in the 6 `VITE_FIREBASE_*` values in `.env.local`.

---

## 3. Deploy Hosting, Security Rules & 7-Day Auto-Purge (TTL)

Install the Firebase CLI and deploy:

```bash
npm install -g firebase-tools
firebase login
firebase use --add   # select your Firebase project
npm run build
firebase deploy
```

`firebase deploy` automatically uploads:
- Your built PWA to **Firebase Hosting** (gives you a free HTTPS URL like `https://your-project.web.app`)
- Member-only security rules from `firestore.rules`
- The **7-day TTL policy** on `auditEvents.expiresAt` from `firestore.indexes.json` (you can verify it under **Firestore -> Time-to-live** in the Firebase Console).

---

## 4. Install on Family iPhones & Android Phones

Share your Firebase Hosting URL (or the **Copy Shareable Invite Link** button inside the app):

- **iPhone (Safari)**:
  1. Open the link in **Safari** and sign in with Google.
  2. Tap the **Share** button (`↑` at the bottom).
  3. Tap **Add to Home Screen** -> **Add**.
- **Android (Chrome)**:
  1. Open the link in **Chrome** and sign in with Google.
  2. Tap the menu (`⋮`) -> **Install app** (or **Add to Home screen**).

It will launch full-screen like a native app with its own icon and receive updates automatically whenever you run `firebase deploy`.
