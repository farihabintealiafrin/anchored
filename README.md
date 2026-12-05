# Anchored

*A quiet place to come back to.*

Anchored is a personal Life OS and sanctuary: daily rhythm, habits and goals, faith, learning, courage, body and money, letters and a private journal, all connected to one gentle store.

- **Live site:** https://farihabintealiafrin.github.io/anchored/
- **Hosting:** GitHub Pages (built by GitHub Actions)
- **Sign-in and data:** Supabase, with two-step verification and Row Level Security

## How it keeps your data private

1. **Password**, then **a 6-digit code** from an authenticator app. Until both pass, the site shows only the sign-in screen.
2. **Database rules (RLS):** the only table only answers to your account, and only after both sign-in steps.
3. **Private Journal:** encrypted on your device with a separate passphrase before it's saved or synced. Supabase only ever sees scrambled text.

The code in this repo is public and holds no personal data. Everything personal lives only in your account.

## One-time setup

You do this once. It takes about 15 minutes. You need a free [Supabase](https://supabase.com) account and this GitHub repository.

### 1. Supabase
1. Create a project (any name, a strong database password, the region closest to you). Wait until it says it's ready.
2. In your Supabase project, open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and press **Run**.
   You should see "Success. No rows returned". Running it again later is safe: it only adds what's missing.
3. **Authentication → Sign In / Providers → Email:** turn off **Allow new users to sign up**, so nobody else can make an account.
4. **Authentication → Multi-Factor:** check that **TOTP (authenticator app)** is enabled. It is on by default.
5. **Authentication → Users → Add user → Create new user:** your email and a strong password, with **Auto Confirm User** ticked.
6. **Authentication → URL Configuration:** Site URL `https://farihabintealiafrin.github.io/anchored/`.
7. **Project Settings → API Keys:** copy the **Project URL** and the **publishable** key (it starts with `sb_publishable_`). Never use or share the secret key; Anchored doesn't need it.

### 2. GitHub
1. Open the repository on GitHub, then **Settings → Secrets and variables → Actions → New repository secret**. Add two secrets:
   - Name `VITE_SUPABASE_URL`, value: the Project URL.
   - Name `VITE_SUPABASE_PUBLISHABLE_KEY`, value: the publishable key.
2. **Settings → Pages → Build and deployment → Source:** choose **GitHub Actions**.
3. Every push to `main` (including merging a pull request) runs the tests, builds the site and publishes it. Watch it under the **Actions** tab: a green tick means the new version is live, usually within two minutes.

### 3. First sign-in
Open the site, sign in, and scan the QR code with Google Authenticator, Microsoft Authenticator or 2FAS. Then go to **Settings → Two-step verification → Add a backup device**, so losing one phone never locks you out.

On your phone, open the site and choose **Add to Home Screen** (Safari: Share button; Chrome: menu). It then opens like an app and works offline.

### If something doesn't work
- **The page is blank or says it can't reach the server:** check that both GitHub secrets are spelled exactly as above, then re-run the latest deploy (**Actions → the newest run → Re-run all jobs**).
- **"Invalid login" though the password is right:** check the user exists under **Authentication → Users** and was auto-confirmed.
- **The 6-digit code is refused:** make sure your phone's clock is set automatically. Codes change every 30 seconds.
- **Lost your authenticator and have no backup device:** in Supabase, **Authentication → Users → your user → Factors**, remove the old factor, then sign in and set up a new one.
- **A deploy failed (red cross in Actions):** open it to see which step. A failing test means the change wasn't published, so the live site is still the last good version.
- **Using your own domain later:** change `BASE_PATH` in `vite.config.js` to `'/'`, set the domain under **Settings → Pages**, and update the Site URL in Supabase.

## Finding your way around
- **Ctrl-K** (or **⌘K** on a Mac, or the search button in the top bar) opens the palette: jump to any room, add a task, start a focus timer, or type a word to search your tasks, goals, books, letters, reflections, journal archive and more. The Private Journal is never searched.
- **Home** gathers today across every room, this week so far, and small patterns it has noticed (once there are a few weeks of logs), plus "On this day".
- **Settings → Sample data** loads six weeks of made-up logs, so you can see the charts before your own data fills them. **Clear sample data** removes only those; your own days are never touched.

## Backups
The **Backup** button in the top bar: export everything as JSON, export CSVs, or import a backup (merge or replace, with a preview first). A gentle dot appears when it's been 7 days.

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
