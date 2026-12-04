# Anchored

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

## Import your old journals
You can bring old journals from Word, Google Docs, Penzu, Dabble Me, Google Keep or Thyself into **Heart → Journal archive**.

1. Export your journals as `.docx`, `.txt`, `.md` or `.csv` files.
2. On your computer, put them in a folder called `import` inside this project. That folder is never committed.
3. Run `python3 scripts/compile-archive.py`. You can add `--source "Penzu"`, `--era "Year one"` or `--private` if you like.
4. It splits entries on date headings like `2023-08-22` and writes `archive.local.json`, which is never committed either.
5. In Anchored, open **Heart → Journal archive → Import your journals** and choose that file. You'll see a preview before anything is saved.

Entries marked private go straight into the **Private Journal**, encrypted on your device, so unlock it before you import. Anchored can also read a plain JSON, CSV or Markdown file directly.

## Private Journal
The Private Journal is locked with its own passphrase, separate from your sign-in.
- Entries are encrypted on your device before they are saved or synced, using PBKDF2 with 600,000 rounds, then AES-GCM 256 with a new random IV for each entry.
- The passphrase is never stored or sent anywhere, so **it can't be recovered**. Write it on paper.
- The journal locks after a few quiet minutes, when you leave the app, and when you sign out.
- Backups keep the Private Journal encrypted.

## Running it on a computer (optional)
```bash
npm install
cp .env.example .env.local   # fill in the two values; never commit this file
npm run dev
npm test
```

## Project layout
See `CLAUDE.md` for the rules every change follows. Main folders: `src/store` (the one store, sync, migrations), `src/auth` (sign-in and two-step), `src/themes`, `src/components/shell`, `src/rooms`, `supabase/schema.sql`.
