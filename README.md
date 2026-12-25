# Anchored

*A quiet place to come back to.*

Anchored is a personal Life OS and sanctuary: daily rhythm, habits and goals, faith, learning, courage, body and money, letters and a private journal, all connected to one gentle store.

- **Live site:** https://farihabintealiafrin.github.io/anchored/
- **Hosting:** GitHub Pages (built by GitHub Actions)
- **Sign-in and data:** Supabase, with two-step verification and Row Level Security

## What's inside

| Room | What it holds |
| --- | --- |
| **Home** | Today across every room, this week so far, small patterns it has noticed, and On this day. |
| **Today** | Day modes with their time blocks, check-in, Top 3, tasks and the plan board, habits, the Faith strip. A second tab holds the Eisenhower matrix and temptation bundling with a focus timer. |
| **Goals & Habits** | The year's goals by life area (progress from a slider, from monthly and weekly steps, or from linked habits), What changed & why, Key Takeaways, Learn to do / NOT do, the habit tracker with floors and stacks, a deep dive per habit, Atomic Habits, weekly and monthly reviews, Year in Pixels. |
| **Faith** | Quran.com portal and reading log (pages can be decimals, like 1.5), prayer times and check-ins with Period Mode, Memorise (Quran pieces, the 99 Names, what you say in every prayer), du'a bank, dhikr counter, sunnah fasting, Friday, reflections. |
| **Mind & Learning** | Prep launchers, Opportunities (a year plan of programmes, jobs, venues and funding with dated steps), applications pipeline, test plans and real results, Master's Compass, courses with tags and notes, debates and ideas, bookshelf, and News with a balanced daily mix. |
| **Courage & Clarity** | Dare & Do (the 1000 Rejections Diary) and the Decision Desk. Always in Crimson & Gold. |
| **Body, Home & Money** | Body and cycle tracker, strength training, meals with recipes and a grocery list, budget and savings, Declutter & life admin, Things to make. |
| **Heart** | Letters (with formatting, writing mode and edit history), Well-being, Reflections and Ramblings (as many as you like each day), **All my writing** (everything you've written in one timeline, with tags and times), and Bring in writing (import from Word, Google Docs, Keep, Penzu, Dabble Me). |
| **Private Journal** | Encrypted on your device with its own passphrase. |
| **Settings** | Name, themes (seven, including Lights Out), rhythm, Calm Sanctuary library, reminders and push, install as an app, habits, day-mode templates, prayer times, Hijri date, privacy, two-step, backups, Recently removed, sample data. Each section folds away. |

The **Sanctuary** button in the top bar opens the Calm Sanctuary (quotes, du'as, Notes from past me, sounds, breathing, slow voice, body check-in) over whatever you're doing.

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
- **Using your own domain later** (e.g. `anchored.yourname.com` instead of the long github.io address): buy a domain from any registrar, then
  1. at the registrar, add a **CNAME** record: name `anchored` (or `www`), value `farihabintealiafrin.github.io`;
  2. on GitHub, **Settings → Pages → Custom domain**, type the domain, **Save**, wait for the DNS check, then tick **Enforce HTTPS**;
  3. ask for `BASE_PATH` in `vite.config.js` to become `'/'` (the app lives at the root of the new address);
  4. in Supabase, **Authentication → URL Configuration**, set the Site URL to the new address.
  The github.io address then forwards to the new one. Sign in again once on each device.

## Finding your way around
- **Ctrl-K** (or **⌘K** on a Mac, or the search button in the top bar) opens the palette: jump to any room, add a task, start a focus timer, or type a word to search your tasks, goals, books, letters, reflections, journal archive and more. The Private Journal is never searched.
- **Press `?`** anywhere for every keyboard shortcut. A few favourites: `N` quick add, `W` write a reflection, `L` new letter, `S` the Sanctuary, `/` search, and `G` then a letter to jump (`G T` Today, `G F` Faith, `G A` All my writing, `G S` Settings). Single keys rest while you're typing.
- **Long sections fold away.** Tap a section's title (the 99 Names, the du'a bank, each part of Settings…) to hide or show it. Each device remembers how you left it.
- **Writing with formatting:** letters, reflections, journal entries and the Private Journal have a small toolbar: font (Serif, Sans, Handwritten, Typewriter), size, bold, italic, underline, strike-through, lists, quote and a small heading. Select words first, then choose. Ctrl-B, Ctrl-I and Ctrl-U work too. Pasted text keeps simple formatting only.
- **Home** gathers today across every room, this week so far, and small patterns it has noticed (once there are a few weeks of logs), plus "On this day".
- **Settings → Sample data** loads six weeks of made-up logs, so you can see the charts before your own data fills them. **Clear sample data** removes only those; your own days are never touched.

## Reminders and the installed app
- **Settings → Reminders:** your own reminders (every day, chosen days or once), a note before each prayer and before clock-out. They ring while Anchored is open (a gentle note inside the app, or a device notification if you allowed them).
- **With Anchored closed:** either set up **push** once (Settings → Reminders → *Set up push*: run [`supabase/push.sql`](supabase/push.sql) in the Supabase SQL Editor, deploy the `anchored-push` Edge Function from [`supabase/functions/anchored-push`](supabase/functions/anchored-push) with "Verify JWT" off, then tap *Turn on push* on each device; on iPhone only from the Home Screen app), or use **Save to calendar** for an `.ics` file you import into Google Calendar.
- **Install it:** Settings → *Use Anchored as an app* shows the Install button and steps for Windows/Mac, Android and iPhone. It then opens in its own window and works offline.
- **News** headlines are gathered every 3 hours by the deploy workflow (`scripts/fetch-news.mjs`) into `news.json` on the same site, so your browser never contacts the news sites.

## Backups
The **Backup** button in the top bar: export everything as JSON, export CSVs, or import a backup (merge or replace, with a preview first). A gentle dot appears when it's been 7 days.

## Bring in your old writing
Everything you bring in shows up in **Heart → All my writing**, with its date, time and tags.

**The easy way, in the app:** open **Heart → Bring in writing** and choose Word (`.docx`), text, Markdown, HTML, CSV or JSON files, or paste text. Everything is read on your device. Anchored splits a file into entries at lines that start with a date like `2023-08-22`, suggests a letter (and who it's for) when a piece starts with "Dear …", guesses a date for undated pieces and marks it "date guessed", and shows you every piece to check before anything is saved. The page lists how to export from Google Docs, Google Keep, Penzu and Dabble Me.

**For years of writing from many apps, on a computer:** the [journal compiler](tools/journal-compiler/README.md) reads Word, Google Docs, Google Keep, Penzu, Dabble Me and Thyself exports together (zips and PDFs too), removes copies, sorts everything by date and writes one `journalArchive.json` to bring in, plus a searchable page you can open offline. Its guide has every step for Windows.

**A smaller helper, for text files with dates in them (optional):**
1. Put the exported `.docx`, `.txt`, `.md` or `.csv` files in a folder called `import` inside this project. That folder is never committed.
2. Run `python3 scripts/compile-archive.py`. You can add `--source "Penzu"`, `--era "Year one"` or `--private` if you like.
3. It splits entries on date headings like `2023-08-22` and writes `archive.local.json`, which is never committed either.
4. In Anchored, open **Heart → Bring in writing** and choose that file. You check every piece before anything is saved.

Entries marked private go straight into the **Private Journal**, encrypted on your device, so unlock it before you import.

**Coming back to an old entry:** open it in reading mode and add a **Then & Now** reply. It is dated and stays with the original, so both live in one place.

## Private Journal
The Private Journal is locked with its own passphrase, separate from your sign-in.
- Entries are encrypted on your device before they are saved or synced, using PBKDF2 with 600,000 rounds, then AES-GCM 256 with a new random IV for each entry.
- The passphrase is never stored or sent anywhere, so **it can't be recovered**. Write it on paper.
- The journal locks after a few quiet minutes, when you leave the app, and when you sign out.
- Backups keep the Private Journal encrypted.
- While it is open, **All my writing** can include it too (tap *Include private writing*). Private pieces carry a lock, and they disappear from that list the moment the journal locks. They are never searched with Ctrl-K, never in insights or On this day, and never in CSV exports.

## Running it on a computer (optional)
```bash
npm install
cp .env.example .env.local   # fill in the two values; never commit this file
npm run dev
npm test
```

## Project layout
See `CLAUDE.md` for the rules every change follows. Main folders: `src/store` (the one store, selectors, sync, migrations), `src/auth` (sign-in and two-step), `src/themes`, `src/components/shell` (top bar, nav, palette, Sanctuary, reminders, shortcuts), `src/components/ui` (shared pieces such as `Fold` and `RichEditor`), `src/rooms`, `src/lib` (dates, Hijri, prayer times, crypto, imports, formatting), `src/data/seed` (templates only), `scripts` (archive compiler, news fetcher), `supabase` (`schema.sql`, `push.sql`, the push function).

`npm test` runs the tests (Vitest); `npm run build` builds the site. Both run on every deploy, and a failing test stops the deploy.
