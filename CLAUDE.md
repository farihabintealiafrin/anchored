# Anchored — rules for every future edit

Anchored is Fariha's personal Life OS and sanctuary. The full brief is `Anchored-Master-Prompt.md` (kept in the project, not the repo). Build in the phases it lists, one at a time. Never drop a feature; only improve.

## Voice (every label, empty state, toast and prompt)
- Warm, soft and direct, like a note she'd write to herself. Never corporate.
- Never punish: no red "FAILED", no "streak lost", no guilt counters. A missed day: "Rest is part of the rhythm." A broken streak: "Welcome back. Day 1 again is still a day."
- A habit done at its 2-minute floor counts as done for streaks (shown in a softer shade).
- Empty states are invitations: "Nothing here yet. Want to write one small thing?"
- No calorie-shaming or scale-anxiety language anywhere.

## One connected store
- All data lives in one Zustand store (`src/store/`), one record per item, grouped into collections listed in `src/store/schema.js`.
- Charts, streaks, totals, progress and lists are worked out by selectors in `src/store/selectors/`. Never store a copy of derived data.
- Write through the store actions only (`add`, `update`, `upsertKeyed`, `setSingleton`, `remove`, `restore`). They save to IndexedDB and queue the cloud sync.
- A device that has never read her cloud data waits for it before opening (`needsCloud` offers Try again), and templates are seeded only after `settled()` with a year-2000 `updatedAt`, so a fresh template can never replace her edited copy. Never stamp a seed with today's `updatedAt`. Removed templates are never purged (their record keeps them from coming back).
- Never change a collection object in place: `liveValues` (`records.js`) and `buildHabitContext` cache by object identity. Selectors read live records through `liveValues`.
- Sync (`sync.js`) pages by (`updated_at`, `id`), keeps an item queued if it changed while being sent, sends purges in groups of 100, and lets one refused row wait without holding back the rest.
- Restoring a backup from another account goes through `adoptBackup` (ids re-derived together, links kept). A merge never mixes private entries locked with different passphrases. `audit.test.jsx` round-trips every collection.
- Deletes are soft for 30 days ("Recently removed") with an undo toast.

## Privacy (non-negotiable)
- Nothing personal in `src/` or anywhere in the repo. Seed data in `src/data/seed/` is templates only.
- Never commit `.env`, `.env.*`, `/import/`, `/private/`, `*.local.json`, `journalArchive*.json` or `.xlsx` files (all gitignored).
- The only keys the app uses are `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, from env vars. Never use or ask for the Supabase secret key.
- Every table has Row Level Security, and every policy requires `user_id = auth.uid()` AND `(auth.jwt() ->> 'aal') = 'aal2'`.
- Nothing renders and no data loads until the session is `aal2` (`src/auth/AuthGate.jsx`).
- Private Journal content is encrypted on the device (Web Crypto, PBKDF2 ≥ 600,000 → AES-GCM 256) before it is saved or synced. It is never logged, synced, searched, exported or shown in insights in plain text. All encrypted items use the `vault` collection; `toRow` in `src/store/sync.js` refuses to sync an unencrypted vault record.
- No analytics or trackers. Third-party calls only when she starts them (Open Library covers, external links).
- Keep the CSP in `src/config/csp.js` strict. Add an origin only when a feature truly needs it.

## Data changes
- Any change to a record's shape needs a migration in `src/store/migrations.js`, a bump of `SCHEMA_VERSION`, and a test.
- Never delete or overwrite user data; prefer additive changes.

## Themes
- Seven themes in `src/themes/themes.js`, each a set of CSS variables. Components use the tokens (`bg-surface`, `text-ink`, `text-muted`, `bg-accent`, `border-line`…), never raw colours.
- Courage & Clarity always uses Crimson & Gold. Faith defaults to Fajr Dawn. She can set a theme per room.
- Lights Out (`lightsout`) is her low-stimulation theme: `#000000` background and panel (OLED off), soft grey text, greys only, no decor, no shadows, no animated entrances (`html[data-theme='lightsout']` in `index.css`). Low-Energy mode never swaps it for Botanical. "Theme follows the day" can use it after Maghrib (`settings.followDayNight`).
- Every theme sets `colorScheme` ('light' or 'dark'); `applyTheme` puts it on `<html>` so native controls match.
- Dropdowns and form controls always take theme colours: `select` uses `--surface-2`/`--text` and its `option`s use `--surface`/`--text` (see `src/styles/index.css`). Never leave a native control on browser defaults. The theme chooser is the swatch picker in `src/components/ui/ThemePicker.jsx`.
- Every theme must pass WCAG AA (4.5:1) for each text/background pair in `src/lib/contrast.js`. `src/test/contrast.test.js` checks this: when adding or changing a theme colour, run it.
- Rooms use thin line icons (lucide-react, 1.5px stroke) through `src/components/ui/RoomIcon.jsx`, never emoji. The anchor is `src/components/ui/AnchorIcon.jsx` (currentColor), the same drawing as `public/favicon.svg` and the app icons.
- Every icon in the app's chrome (top bar, status line, buttons, headings, palette, capture) is a lucide line icon via `Icon` in `RoomIcon.jsx`. Emoji stay only in her own data (habit and day-mode icons).
- The top bar never changes layout between themes: controls stay on one line (`flex-nowrap`), the theme picker has a fixed width and truncates names.
- Main-page atmosphere lives in `src/components/shell/MainDecor.jsx` (behind content, `z-0`), same rules as the sidebar decor.
- Each theme has a sidebar panel (`--panel`, `--panel-bg`, `--panel-edge`, `--brand`) and atmosphere in `src/components/shell/SidebarDecor.jsx`: inline SVG and CSS only, soft, blurred, low-contrast, hidden with "Reduce effects". Sidebar text must pass AA on `--panel`.
- Calm Sanctuary sections: Quote, Du'a & Dhikr, Notes (with "Show me a small light"), Pause & redirect (`PauseRedirect`: one physical reset, then one alternative spun from `settings.calm.redirects`), Sound, Breathe, Voice, Body check-in (a tappable body map, `SOMATIC_STEPS` with `reset` and `mantra`, or all four in turn) and Proof of progress. `open('calm', '<section>')` opens straight on one.
- Respect `prefers-reduced-motion` and the "Reduce effects" setting. Motion is slow (200–400 ms) and nothing blinks.

## Faith
- Every Hijri date goes through `src/lib/hijri.js` with `settings.hijriOffset` (−1/0/+1): top bar, Ayyam al-Bid, Ramadan.
- Quran.com always opens in a new tab (`target="_blank" rel="noopener"`), never an iframe.
- The Faith du'a bank and the Calm Sanctuary share one `dua` collection. Every du'a, Qur'an or hadith text shows "Verify before relying on this."
- Faith → Memorise: the 99 Names and the prayer recitations are `memoryItem` records (seeded, `verify: true`); Quran pieces are `hifzPiece` records with `stage` and `revisions` dates. Today's new/revise day comes from `hifzDay(settings.hifz, today)` (every other day, or the gentler one-in-three); never store it. A Name with a long transliteration (`isLongName`) spans two columns in a dense grid so no gap is left beside it.
- Period Mode hides prayer check-ins with no streak effect (`excusedInPeriod`). Reciting Quran is derived from `quranLog`; never write a habit check-in for it.

## Mind & Learning
- Courses have free `tags` and `notes`. Tag lists and tag filtering come from `src/store/selectors/tags.js` (`allTags`, `filterByTags` with any/all); the multi-select dropdown is `TagFilter`, free tag entry is `TagInput` (RecordForm type `tagInput`).
- Programme seeds are empty placeholders marked "verify details": never pre-fill fees or requirements. Scholarship deadlines in `APPLICATION_RESEARCH` (`src/data/seed/mind.js`) are public dates she asked for: each needs a source link, `checkedOn`, and "expected" wording when unconfirmed. `fillSeeded` only fills empty fields, never her edits.
- Applications carry an `intake` year (no intake = the current one, `currentIntake`). The master document list is the `masterDoc` collection.
- Applications is also the Fall 2028 grad & scholarship tracker (no separate tab): optional `institution`, `country`, `funding`, `greRequired`/`ieltsRequired` ('Yes'/'No'/'Not sure yet'), `lorCount`, `portalUrl`; kinds programme/scholarship/school/job; a Board/Table switch (remembered per device in `localStorage` `anchored.applications`). Table rows, filters and the nearest-deadline sort come from `applicationRows`; checklist progress from `docProgress`/`checklistFor`; LoRs received from linked `lorRequest`s (`lorProgress`). Never store progress.
- IELTS scores go in half bands (`cleanScore`); a target is a number or `{ min, max }`; real exam results are `testResult` records.
- Exams are self-serve `testPlan` records (Mind → Prep & tests → Add exam): `test` is the name, `scoreFields` her own parts (main score first), `status` 'active' | 'archived', optional `finalScore`. A mock is one `practiceScore` with `scores`, `source`, `takeaways`; old one-part rows are read through `examMocks`. Status, final score and lists come from `examStatus`, `examFinal`, `examLists`; an old plan with a real result and no status counts as finished. Archived exams sit in the folded Completed exams section and leave Do First. Never add separate exam tables.
- Backup (`buildExport`) writes every collection the store holds, known or not, into one .json; a new collection still belongs in `COLLECTIONS`.
- A programme at Applying has exactly one pipeline card (`ensureApplication`). Deadlines and exam dates ≤ 14 days show in Do First via `upcomingDeadlines`, never as stored tasks.
- Mind → Mentors (`/mind/mentors`) is the Mentorship & LoR log: `mentor` records (name, `roleAffiliation`, `category`, `contact`, `lorStatus`, `nextFollowup`, `followupReminder`, `followupTime`, `archived`) and one `mentorNote` per dated conversation (`kind`: talk/advice/shared). Last contacted comes from `lastContacted` in `src/store/selectors/mentors.js` (latest note or her hand-set date), never copied. Follow-ups ≤ 14 days reach Do First through `upcomingDeadlines`; with the reminder on they ring through `remindersOn` (so push gets them), never as stored `reminder` records. Per-application letters stay `lorRequest` records, linked by `mentorId`.
- Applications can be put away (`archived`) into the folded Completed drawer (`archivedApplications`); archived cards leave the board, table, master-doc counts and Do First. "How it ended" (Accepted / Not this time) lives in one home: on the plan opportunity's status when the card came from one, else on the card's `outcome` (`appOutcome`/`outcomePatch` in `src/store/selectors/applicationOutcome.js`). A no offers "Log in Dare & Do", a pre-filled rejected `dare` with `applicationId` (`rejectionDare`); never log it twice (`rejectionDareFor`). Finished courses fold into Completed.
- Mind → Research (`/mind/research`): the Ideas & Paper Bank is `researchNote` records (kinds idea/dataset/paper plus the older notebook kinds, free `tags` with Health/Development/Finance/Policy/Econometrics suggested); active papers are `researchProject` records (`title`, `draftStatus`, `todos` [{ id, text, done }], `venues`, `feedbackNotes`, `link`, `archived`). Lists and filters come from `src/store/selectors/research.js`. Master's Compass only links here.
- Mind → Opportunities: `opportunity` and `opportunityStep` records. This month, the year plan, the shortlist, busy months, watch-outs, "check the new call" and Do First items all come from `src/store/selectors/opportunities.js`; never store them. An opportunity at "Start applying" gets exactly one pipeline card (`startApplying`, which links a seeded card via `applicationSeed`). One home for each thing: while an opportunity has a live card (`cardFor`: by `applicationId`, the card's `opportunityId`, or the same seed), the card holds the stage, deadline and checklist; `withCard`/`opportunityList` show the opportunity with the card's deadline and a status worked out from its stage. Only the outcome (Accepted / Not this time / Skipped) is set on the opportunity. Never copy a card's stage or deadline into the opportunity. Her plan never goes in the repo: it comes in through "Bring in a plan file" (`planImport`, stable `plan:<key>` ids), which never overwrites an item she has edited (`updatedAt !== importedAt`) or removed.
- Her Google Sheet is the main copy of her plan. Anchored never signs in to Google and adds no CSP origin: "Refresh from my sheet" reads the sheet's CSV download on the device (`sheetRefresh` in `src/lib/sheetSync.js`: rows matched by ID, plan key or same task text; a row unchanged since the last refresh (`sheetHash`) leaves her ticks alone; a changed row wins; a step she removed stays removed), and "Download for my sheet" writes `SHEET_HEADERS` back out. Her Drive links live in `settings.plan.links`, never in the repo.
- Tiers 1–4 (`tier` on opportunities and steps; a step without one takes its opportunity's, else 2), quiet periods (Ramadan lighter; both Eids, Ashura and Pohela Boishakh rest days, via `hijri.js` and her offset; plus her own in `settings.plan.quiet`), the burnout rule (`burnoutCheck`: two weeks of under-6-hour sleep from `dayLog.sleep`, or two `planCheck` weeks behind on readings, offers to rest the lowest active tier; Tier 1 never rests) and this week's plan (`weekPlan`: free daytime days in `settings.plan.focusDays`, Tier 1 first, `perWeek` cap) all live in `src/store/selectors/plan.js`; never store them. A step sent to Today is a task with `opportunityStepId`, and ticking that task ticks the step.
- Book covers come from Open Library only when she taps "Find cover", or from her own upload (`cover.data`, shrunk by `src/lib/images.js`); otherwise the generated spine colour shows. "Find details" asks Open Library only when tapped and fills only empty fields.

## Courage & Clarity
- The Umbrella Check (Decision Desk) is `umbrellaCheck` records (`what`, `umbrella`, `want`, `peace` as 'yes'/'no', `verdict`); the hint and pattern come from `umbrellaHint`/`umbrellaPattern` in `courage.js`.
- The room always uses Crimson & Gold (`fixedTheme` in `src/config/rooms.js`).
- Brave-thing counts, XP, level, badges and the fear chart come from `src/store/selectors/courage.js`; never store them. A Rejected dare earns +10 XP and a gold Badge of Courage; Started counts as courage too.
- Values (top 5, ranked) become the first criteria of every new decision. Decision reviews and life-direction decide-by dates reach Do First through `upcomingDeadlines`, never as stored tasks.
- The istikhara du'a shown in the Decision Desk comes from the shared `dua` collection with "Verify before relying on this."

## Body, Home & Money
- Body copy is about strength, energy and care. Weight shows the 7-day average prominently and single weigh-ins faintly; never shame, never calories.
- `bodyLog` is one record per date; water, steps, mood and energy stay on `dayLog` (never copied). Cycle phases are estimated in `src/store/selectors/body.js` and drawn as bands behind the weight chart.
- Recipes have `category`, `tags` and `instructions` (one step per line); the library filters by category. Phone meal planning shows one day at a time; desktop keeps the full week.
- Grocery lists, prep lists, week protein, budget totals and savings progress are derived (`groceryList`, `prepList`, `monthSummary`, `savingsProgress`). Savings are `transaction`s with `type: 'saving'`.
- Body, Home & Money also holds Declutter (`tidyJob`: steps with ticks, `rounds` of finished dates, a step can be sent to Today as a task) and Things to make (`makeProject`: Idea → Gathering materials → Making → Done, materials checklist, tags). Seeds are templates; never put her account or profile names in them.
- Body → Movement (route `/body/strength`) holds the gym (templates, sets × reps × weight, progressive overload) and the swim log (`swimSession`: `date`, `minutes`, `laps`, `poolLength`, `focus` tags, `notes`); distance and the trend come from `swimSessions`/`swimTrend`, never stored.
- Recipes scale from what she has of one ingredient (`scaleRecipe`, on screen only, never saved). "Send missing to groceries" adds `groceryItem` extras (`name`, `qty`, `unit`, `category`, `mealId`) for ingredients not in the pantry or already on that week's list (`missingIngredients`).
- A workout counts for habits only when `done !== false`; the 10-minute floor counts as a floor-level workout. Measurements stay hidden until she turns them on.

## Heart & Private Journal
- Small lights are the good things, savouring and kindness `wellbeingEntry` records (each may carry `images`); `smallLights`/`smallLightFor` in `calm.js` pick one for Home, Low-Battery and the Sanctuary. Never a separate collection.
- The 1-tap check-in is a `reflection` with `kind: 'checkin'` and a `reaction` from `REACTIONS`; All my writing shows it as type checkin with a badge. Pieces pinned with `processLater` (reflections and plain archive entries) and quick stubs wait in the folded Process Later drawer (`processLaterList`). Import sources show as pills.
- Crypto lives in `src/lib/vaultCrypto.js`; the unlocked key and readable entries live only in memory in `src/store/vault.js`. Save private items only through `saveVaultEntry`; never put their text in any other collection.
- Moving something into the Private Journal scrubs its text from the plain record before the soft delete (`scrubAndRemove`).
- `VaultGuard` locks after `settings.autoLockMinutes`, when the page is hidden, and on sign-out. Private items never appear in On this day, search, insights or CSV exports. Backups keep them encrypted. The one exception is Heart → All my writing: while the journal is unlocked and she turns on "Include private writing" (a device-only choice), `allWriting` adds the in-memory decrypted entries, each marked with a lock; they vanish again when it locks.
- Archive imports that are marked private go to the vault and are skipped while it is locked. `scripts/compile-archive.py` reads `/import/` and writes `archive.local.json`; both are gitignored.
- Pictures attached to entries are shrunk on the device and stored in the record (`images: [{ id, data, caption }]`); in the Private Journal they live inside the encrypted payload. CSV exports never include picture data.
- An imported piece with no clear date gets a best guess from `estimateDate` (a date or month in the text, the Word file's created date, the file's saved date, a year in the text, then today) and carries `dateGuessed: true` until she changes the date; the app shows "date guessed" wherever that date appears.
- Imported writing goes through `importEntries`: journal pieces → `archiveEntry`, `type: 'letter'` → `letter` with `personIds`, `toSelf` (for someone and for her), `writtenOn`, `source`. Word files are read on the device by `src/lib/docx.js`.
- Letters to Future Fariha stay sealed (`isSealed`) until their open-on date once she seals them.
- Formatted writing (letters, reflections, archive entries, Private Journal) uses `RichEditor` and `RichText` with `src/lib/richText.js`. A record keeps `body` (plain words: search, word counts, previews, CSV) and `rich` (cleaned HTML: bold, italic, underline, strike, lists, quote, small heading, four fonts, four sizes). Every editor writes both; `sanitizeRich` runs on save, paste and display; `showsRich` falls back to `body` if they ever differ. Never render her HTML without it.
- Heart → All my writing (`/heart/archive`) is one timeline from `allWriting` in `src/store/selectors/heart.js`: archive entries, reflections, ramblings, letters (sealed ones title-only), Faith reflections and Notes from past me, with date, time and tags. Reflections can be written several times a day, each its own record.

## Long pages and shortcuts
- Every card heading folds its card away: `SectionTitle` (in `rooms/mind/shared.jsx` and `rooms/faith/shared.jsx`) and `FoldHeading` hide everything else in their parent element through `[data-folded]` in `index.css`, remembered per device under the heading's words (or `name`/`foldName`). New cards get this by using `SectionTitle` or `FoldHeading`; `fold={false}` opts out.
- Bringing writing in happens in one place, Heart → Bring in writing (it reads `archive.local.json` too); All my writing links there.
- Long sections fold away with `Fold` (`src/components/ui/Fold.jsx`): the title row is the toggle, a `summary` line shows while folded, and the open/closed choice is remembered per device in `localStorage` (`anchored.folds`), never synced. Settings sections are folds (You, Look and feel and Rhythm open by default); links that jump to a section pass `forceOpen`.
- Keyboard shortcuts live in one list, `src/lib/shortcuts.js`; the "?" panel is drawn from it. Single keys never fire while she is typing or when a dialog is open.
- Quran pages accept decimals; sums go through `round2`.

## Accessibility and quality
- Dialogs use `Modal` (drawn through `Portal`, above the phone's bottom bar, fitted above the on-screen keyboard). A full-screen layer inside a room must use `Portal` too. A checkbox whose words sit elsewhere uses `Tick`. Never dim text with `opacity-*`: it breaks AA contrast.
- A sign-in check that fails for lack of a connection is 'offline', never 'signed out' or 'set up two-step' (`stepFor` in `useAuth.js`).
- Mobile-first (360 px), keyboard-accessible, visible focus, 44 px touch targets, every drag action has a button alternative.
- `npm test` and `npm run build` must pass with no console errors before every commit.

## Hosting
- GitHub Pages only, deployed by `.github/workflows/deploy.yml` on push to `main`. `HashRouter`. Base path set once in `vite.config.js` (`BASE_PATH`).

## Home, search and sample data
- Quick capture (N, the + button, or Ctrl-K commands) saves one line straight to its home: task, parking lot, rambling (`reflection` kind rambling), research idea (`researchNote` kind idea), rejection (rejected `dare`), mentor note (`mentorNote`), dare, good thing, book quote, expense. Enter saves; Shift+Enter is a new line. Ctrl-K stays search and commands.
- Low-Battery mode is `dayLog.lowBattery` for today only (so it ends by itself tomorrow). While on, Home and Today show only `LowBatteryView` (habit floors, one tiny thing = Top 3's first line, the Sanctuary); the boards fold away. It never changes the theme or the day mode.
- The 2-Minute Weekly Reset (Home, Friday to Sunday, `WeeklyReset`) writes `finished`, `stuck` and `nextTop3` into the same `weeklyReview` record that Goals → Reviews shows; never a second record.
- Planning ahead (from `settings.reminders.planFrom`, 1 Jan 2027): tomorrow's Top 3 is tomorrow's own `dayLog.top3` (`PlanTomorrow`, evening on Today), next week's Top 3 is `weeklyReview.nextTop3` (shown next week on Today as "This week" via `weekFocus`), next month's goals are `monthlyReflection.goals` of that month (`MonthPlan` on Home in the last three days, shown via `monthGoals`). The nudges come from `planningRemindersOn` in `src/store/selectors/planAhead.js` inside `remindersOn` (so push gets them); never stored as `reminder` records.
- Proof of Progress (Home card and a Calm Sanctuary section) is worked out by `proofOfProgress` in `src/store/selectors/progress.js`: finished exams, courses, books, applications sent, brave things, rejections, milestones and habit check-ins. Never stored.
- The greeting rotates through neutral-to-warm lines (`GREETINGS` in `src/lib/dates.js`), never consoling ones; the Sanctuary holds the gentle words. Today has two tabs: My day, and Priorities & rewards (Eisenhower + temptation bundling).
- Home's summary comes from `src/store/selectors/insights.js` (`homeInsights`). Cross-room curiosities need at least 5 days on each side and are worded as observations, never verdicts.
- Global search (Ctrl-K) indexes plain records through `searchIndex` in `src/store/selectors/search.js`. It never reads `vault`, skips private archive entries and shows only the title of a sealed letter.
- Sample data (`src/data/demo.js`) tags every record `demo: true`, never writes over a date she already has, and `purgeDemo` clears it for good. Editing a sample record clears its tag, so it becomes hers.
- The skip link focuses `#main` by script (a plain `#main` link would change the HashRouter route). Big overlays (Sanctuary, shutdown ritual, backup) load lazily in `AppShell`. Libraries are split into `react`, `supabase` and `charts` chunks in `vite.config.js`.

## News, reminders and the installed app
- News headlines come from `news.json`, gathered from public feeds by `scripts/fetch-news.mjs` in the deploy workflow (on every deploy and every 3 hours) and served from the same site. Never add a news origin to the CSP or fetch feeds from the browser. The source list is `src/data/newsSources.js` (public facts only); her lens per source lives in `settings.news.lens`.
- The daily mix (≈3 her usual lens : 1 neutral : 1 another view) is worked out by `dailyMix` in `src/store/selectors/news.js`, seeded by the date; never stored. Daily Stoic has its own slot. Paywalled sources say "headline only" and link out; never copy full text. Saved stories are `newsSaved` records.
- Reminders are `reminder` records plus `settings.reminders` (prayers, clock-out, notify). `ReminderEngine` (in `AppShell`) rings them only while the app is open: a toast when she's looking, a device notification otherwise (if allowed on that device). Which ones already rang is device-only (`localStorage`). With the app closed, only two things ring them: closed-app push (below) once she set it up, or the calendar file (`src/lib/ics.js`).
- `public/sw-notify.js` is imported into the service worker for notification taps. The build must stay deterministic so the scheduled news deploys don't change `sw.js` and reload her app.
- The install prompt is caught in `src/lib/install.js` (`listenForInstall` in `main.jsx`); Settings → "Use Anchored as an app" shows the button and steps.
- Closed-app push: `supabase/push.sql` (tables `push_subscription`, `push_schedule` with the same own-rows + aal2 RLS; server-only `push_config`; a pg_cron timer each minute) and the Edge Function `supabase/functions/anchored-push`. The function uses only the publishable key and reaches data only through the `anchored_push_*` SQL functions, which check the timer's random password. Never give it the secret key. The app writes the next 14 days of times (`pushScheduleRows`) via `src/lib/push.js`; `sw-notify.js` shows pushes (or hands them to the focused app). Settings → Reminders → "Set up push" fills her project URL into the SQL.

## Calendar & meetings
- Events are `event` records in the one store (no separate Supabase table): `title`, `category` (Meeting, Deadline, Exam, Personal), `date`, `startTime` (empty = all-day), `endTime`, `meetingLink` (only http(s), through `safeLink`), `location`, `reminderOffsets` (`0`, `15m`, `1h`, `1d`, `1w`), `prepNotes` and `afterNotes` ({ body, rich }), `done`, plus `repeat` (none, weekly, biweekly, monthly), `repeatUntil`, `doneDates` and `skipDates`.
- A repeating event is one record; its dates come from `datesOf`/`eventOccurrences` in `src/store/selectors/eventDates.js` (never stored as copies). Done and Skip work per date (`doneDates`, `skipDates`); Edit changes the whole series. The agenda shows only the next date of a series. Repeats go to Google Calendar (`recur`) and .ics as an RRULE (`rruleOf`).
- A finished event can send "Follow up: …" to Today as a task with `eventId`; Duplicate opens a copy in the editor.
- Countdowns, the month grid, the agenda and reminder times come from `src/store/selectors/calendar.js`; never store them. Each kind has a shape as well as a colour token, so they read in every theme (Lights Out included).
- The calendar shows other rooms' dates by reading `upcomingDeadlines` (never copying them); `SOURCE_INFO` maps each source to the page where it lives. Deadline/Exam events reach Do First up to 14 days ahead, meetings and personal plans today and tomorrow.
- Event reminders ring through `remindersOn` (`eventRemindersOn`), so they reach the in-app ring, device notifications and closed-app push with no extra code. All-day events ring at 8 am on the day or 9 am the days before.
- "Add to Google Calendar" is a plain link that opens only when tapped, with the title, time, place and meeting link; prep notes never leave Anchored. The `.ics` download does the same for other calendar apps.

## Guide and headings
- Settings → Guide (`/settings/guide`, `GuidePage` in `src/components/guide/Guide.jsx`) is drawn from `src/data/guide.js`: one entry per room tab (purpose, what you can do, how it links up), `GUIDE_ANYWHERE`, and `WHERE_DOES_IT_GO`. A new tab or section gets a guide entry in the same change (`guide.test.jsx` checks every room tab has one). A faint "About this page" link at the foot of every page (`PageHelp` in `AppShell`, also Ctrl-K → About this page) opens the entry for the current page (`guideFor`); nothing sits beside the page title.
- Headings read in Title Case: `SectionTitle`, `FoldHeading`, `Fold`, `RoomHeading` and tab labels pass plain-string titles through `titleCase` (`src/lib/titleCase.js`; small words stay lower, words with a capital stay as they are, sentences are left alone). Hand-written `<h2>`/`<h3>` headings are written in Title Case. Fold memory keys use the original words, so folds stay remembered.
- Room tabs (`Tabs`) never show a scrollbar: a ‹ or › button appears only on a side where tabs are cut off, and the open tab is centred.
