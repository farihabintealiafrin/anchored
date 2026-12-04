# ⚓ Anchored

*A quiet place to come back to.*

Anchored is a personal Life OS and sanctuary: daily rhythm, habits and goals, faith, learning, courage, body and money, letters and a private journal, all connected to one gentle store.

- **Live site:** https://farihabintealiafrin.github.io/anchored/
- **Hosting:** GitHub Pages (built by GitHub Actions)
- **Sign-in and data:** Supabase, with two-step verification and Row Level Security

## How it keeps your data private

1. **Password**, then **a 6-digit code** from an authenticator app. Until both pass, the site shows only the sign-in screen.
2. **Database rules (RLS):** the only table only answers to your account, and only after both sign-in steps.
3. **Private Journal** (arrives in phase 8): encrypted on your device with a separate passphrase before it's saved or synced.

The code in this repo is public and holds no personal data. Everything personal lives only in your account.

## One-time setup

### 1. Supabase
1. In your Supabase project, open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and press **Run**.
2. **Authentication → Sign In / Providers → Email:** turn off **Allow new users to sign up**.
3. **Authentication → Users → Add user → Create new user:** your email and a strong password, with **Auto Confirm User** ticked.
4. **Authentication → URL Configuration:** Site URL `https://farihabintealiafrin.github.io/anchored/`.
5. **Project Settings → API Keys:** copy the **Project URL** and the **publishable** key. Never use the secret key.

### 2. GitHub
1. **Settings → Secrets and variables → Actions → New repository secret:** add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. **Settings → Pages → Build and deployment → Source:** GitHub Actions.
3. Every push to `main` runs the tests, builds and deploys. Watch it under the **Actions** tab.

### 3. First sign-in
Open the site, sign in, and scan the QR code with Google Authenticator, Microsoft Authenticator or 2FAS. Then go to **Settings → Two-step verification → Add a backup device**.

## Backups
Header **💾 Backup**: export everything as JSON, export CSVs, or import a backup (merge or replace, with a preview first). A gentle dot appears when it's been 7 days.

## Running it on a computer (optional)
```bash
npm install
cp .env.example .env.local   # fill in the two values; never commit this file
npm run dev
npm test
```

## Project layout
See `CLAUDE.md` for the rules every change follows. Main folders: `src/store` (the one store, sync, migrations), `src/auth` (sign-in and two-step), `src/themes`, `src/components/shell`, `src/rooms`, `supabase/schema.sql`.
