// The in-app Guide: what each room and section is for, what can be done there, and how it
// links to the rest of Anchored. Settings → Guide shows all of it (searchable), and the
// faint "About this page" link at the foot of each page opens the entry for the page she is on.
// Keep this in step with the app: a new tab or section gets an entry here (guide.test.js
// checks that every room tab has one).

export const GUIDE = [
  // ── Home ──────────────────────────────────────────────────────────────
  {
    id: 'home',
    room: 'Home',
    path: '/',
    title: 'Home',
    purpose: 'A calm first look at your day: the greeting, what is coming up, and small things your own logs have noticed.',
    canDo: [
      'See today at a glance: prayers, Top 3, habits and the nearest dates.',
      'Read gentle observations from your logs (they need at least 5 days of data on each side).',
      'Jot a stray thought in the Parking Lot so it stops circling.',
      'Tap "Low battery today?" on a foggy day: only your habit floors, one tiny thing and the Calm Sanctuary stay. It turns itself off tomorrow.',
      'On Fridays to Sundays, fill the 2-Minute Weekly Reset: 3 things you finished, 1 thing that felt stuck, and next week\'s Top 3.',
      'Open Proof of Progress for a calm receipt of finished exams, courses, books, applications, brave things and habits kept.',
      'In the last three days of a month, set next month\'s main goals.',
      'Tap "Show me a small light" for one warm moment you once kept.',
    ],
    connects: [
      { text: 'Everything here comes from the other rooms; nothing is stored twice.' },
      { text: 'Parked thoughts can be turned into tasks on Today.', to: '/today' },
      { text: 'The Weekly Reset writes into the same weekly review as Goals → Reviews.', to: '/goals/reviews' },
      { text: 'Proof of Progress is also a section in the Calm Sanctuary.' },
    ],
    keywords: 'dashboard start insights greeting parking lot low battery foggy weekly reset proof of progress receipt',
  },

  // ── Today ─────────────────────────────────────────────────────────────
  {
    id: 'today',
    room: 'Today',
    path: '/today',
    title: 'My Day',
    purpose: 'Where the day itself happens: what you will do, in what order, and how you are doing.',
    canDo: [
      "Pick a day mode (for example a work day or a rest day); it sets the day's time blocks.",
      "Choose Today's Top 3 and drag tasks onto the plan board (every drag has a button too).",
      'Tick habits. A habit done at its 2-minute floor still counts, shown in a softer shade.',
      'Check in on mood, energy, water and sleep, and read the du\'a of the day.',
      'Run a focus timer, then clock out with the shutdown ritual in the evening.',
      'Turn on Low-Battery for a foggy day: the boards fold away until tomorrow. (A day mode changes your schedule; Low-Battery only quiets the page.)',
      'Tap Pause & redirect before numbing out: one physical reset first, then one gentle alternative.',
      'In the evening, set tomorrow\'s Top 3. This week\'s Top 3 and this month\'s goals show at the top when you have set them.',
      'Do the 1-tap check-in: one word and a sentence or two.',
    ],
    connects: [
      { text: 'Do First collects deadlines, exams, follow-ups and reviews from every room, up to 14 days ahead.' },
      { text: 'Habits are set up in Goals & Habits.', to: '/goals/habits' },
      { text: 'Steps from Opportunities, Declutter and Calendar can be sent here as tasks.' },
    ],
    keywords: 'tasks top three day mode plan board check in focus timer clock out shutdown habits do first low battery pause redirect plan tomorrow',
  },
  {
    id: 'today-focus',
    room: 'Today',
    path: '/today/focus',
    title: 'Priorities & Rewards',
    purpose: 'For sorting what matters from what shouts, and pairing hard things with something you enjoy.',
    canDo: [
      'Sort tasks into the Eisenhower grid: do, plan, pass on, or let go.',
      'Use temptation bundling: pair a task you avoid with a treat you only get while doing it.',
    ],
    connects: [{ text: 'The same tasks as My Day, just seen another way.', to: '/today' }],
    keywords: 'eisenhower urgent important temptation bundling reward',
  },

  // ── Calendar ──────────────────────────────────────────────────────────
  {
    id: 'calendar',
    room: 'Calendar',
    path: '/calendar',
    title: 'Calendar & Meetings',
    purpose: 'Your meetings, deadlines, exams and personal plans in one month view, plus the dates other rooms already know about.',
    canDo: [
      'Add an event with a time, place, meeting link and reminders (at the time, 15 minutes, 1 hour, 1 day or 1 week before).',
      'Make it repeat weekly, every two weeks or monthly. Done and Skip work one date at a time.',
      'Write prep notes before and notes after. Prep notes never leave Anchored.',
      'Send "Follow up: …" to Today once it is done, or duplicate it.',
      'Add it to Google Calendar or download an .ics file for other calendar apps.',
    ],
    connects: [
      { text: 'Application deadlines, exam dates and mentor follow-ups show here without being copied.' },
      { text: 'Deadlines and exams reach Do First on Today up to 14 days ahead.', to: '/today' },
      { text: 'Reminders ring in the app, as device notifications, and as closed-app push once set up.', to: '/settings?section=reminders' },
    ],
    keywords: 'events meeting appointment deadline exam repeat reminder google calendar ics agenda countdown',
  },

  // ── Goals & Habits ────────────────────────────────────────────────────
  {
    id: 'goals',
    room: 'Goals & Habits',
    path: '/goals',
    title: 'Goals',
    purpose: "This year's goals, grouped by area of life, with what changed along the way and why.",
    canDo: [
      'Add goals by area and track their progress.',
      'Write key takeaways, and what you are learning to do and learning NOT to do.',
      'Keep a note of what changed and why, so changing course is part of the story.',
    ],
    connects: [{ text: 'Habits are the daily steps under your goals.', to: '/goals/habits' }],
    keywords: 'goals year areas progress takeaways',
  },
  {
    id: 'goals-habits',
    room: 'Goals & Habits',
    path: '/goals/habits',
    title: 'Habits',
    purpose: 'Your habits, their streaks, and the little patterns between them.',
    canDo: [
      'Add, edit, reorder or rest a habit, with its 2-minute floor and habit stack.',
      'See streaks. A missed day is rest, and Day 1 again is still a day.',
      'Rest a habit for a season without losing its history.',
    ],
    connects: [
      { text: 'You tick habits on Today.', to: '/today' },
      { text: 'Prayers and Quran reading are counted from Faith on their own.', to: '/faith' },
    ],
    keywords: 'habit streak floor stack rest',
  },
  {
    id: 'goals-deep',
    room: 'Goals & Habits',
    path: '/goals/deep-dive',
    title: 'Deep Dive',
    purpose: 'One habit at a time, up close: a year heatmap, month by month, and your notes on it.',
    canDo: ['Pick a habit and see its last year and its months.', 'Keep notes on what helps it happen.'],
    connects: [{ text: 'Data comes from your ticks on Today.' }],
    keywords: 'heatmap year month habit history notes',
  },
  {
    id: 'goals-atomic',
    room: 'Goals & Habits',
    path: '/goals/atomic',
    title: 'Atomic Habits',
    purpose: 'Identity first: who you are becoming, the 1% compounding idea, and the four laws for each habit.',
    canDo: ['Write "I am someone who…" statements.', 'Plan each habit with the four laws: obvious, attractive, easy, satisfying.'],
    connects: [{ text: 'The four laws are also in each habit\'s editor.', to: '/goals/habits' }],
    keywords: 'identity four laws compounding james clear',
  },
  {
    id: 'goals-reviews',
    room: 'Goals & Habits',
    path: '/goals/reviews',
    title: 'Reviews',
    purpose: 'Weekly and monthly looking-back, and On This Day from earlier years.',
    canDo: ['Do a weekly review.', 'Write a monthly reflection.', 'See what you wrote and did on this day before.'],
    connects: [{ text: 'Also in Search (Ctrl K) as "Weekly review".' }],
    keywords: 'weekly review monthly reflection on this day',
  },

  // ── Mind & Learning ───────────────────────────────────────────────────
  {
    id: 'mind-prep',
    room: 'Mind & Learning',
    path: '/mind',
    title: 'Prep & Tests',
    purpose: 'Every exam you are preparing for (IELTS, GRE or any other), your mocks, and your real results.',
    canDo: [
      'Add an exam with your own score parts and a target.',
      'Log a mock with its scores, where it came from, and what you took away.',
      'Record real results. When an exam is done, it moves to Completed Exams.',
      'Keep your prep apps and links in Prep & Launchers.',
    ],
    connects: [
      { text: 'Exam dates reach Do First and the Calendar on their own, 14 days ahead.', to: '/calendar' },
      { text: 'Scores you need for a programme sit on its card in Applications.', to: '/mind/applications' },
    ],
    keywords: 'exam ielts gre mock score target result practice launcher prep app',
  },
  {
    id: 'mind-opportunities',
    room: 'Mind & Learning',
    path: '/mind/opportunities',
    title: 'Opportunities',
    purpose: 'Your year plan of things to apply for or work towards, step by step, by month and by tier.',
    canDo: [
      'Add an opportunity and break it into steps. Send a step to Today.',
      'See this month, the year plan, the shortlist, busy months and watch-outs.',
      'Bring in a plan file, or refresh from your Google Sheet (read on your device).',
      'Set tiers 1 to 4, focus days and quiet periods. When things get heavy, it offers to rest the lowest tier.',
      'Move one to "Start applying" and it gets a card in Applications.',
    ],
    connects: [
      { text: 'Once it has an Applications card, the card holds its stage, deadline and checklist.', to: '/mind/applications' },
      { text: 'Ticking the task on Today ticks the step here.', to: '/today' },
    ],
    keywords: 'plan year tier sheet google steps shortlist quiet burnout fellowship conference',
  },
  {
    id: 'mind-applications',
    room: 'Mind & Learning',
    path: '/mind/applications',
    title: 'Applications',
    purpose: 'One card per thing you are applying to: programmes, scholarships, summer schools and jobs. It is also your Fall 2028 grad tracker.',
    canDo: [
      'Move cards through stages on the Board, or see everything in the Table.',
      'Fill in institution, country, funding, GRE/IELTS needed, letters needed and the portal link.',
      'Tick each card\'s documents; the master list is "Documents I\'ll need".',
      'Link letter requests to your mentors to see how many letters have come in.',
      'Mark how it ended (Accepted or Not this time). A no gets a one-tap "Log in Dare & Do".',
      'Move a finished card to the folded Completed drawer at the bottom; nothing is deleted.',
    ],
    connects: [
      { text: 'Deadlines reach Do First and the Calendar.', to: '/calendar' },
      { text: 'Referees live in Mentors.', to: '/mind/mentors' },
      { text: 'A no becomes a Badge of Courage in your 1000 Rejections Diary.', to: '/courage' },
      { text: "Programmes you are comparing live in Master's Compass.", to: '/mind/compass' },
    ],
    keywords: 'application programme scholarship grad school deadline sop cv lor documents portal board table fall 2028',
  },
  {
    id: 'mind-compass',
    room: 'Mind & Learning',
    path: '/mind/compass',
    title: "Master's Compass",
    purpose: "For deciding where and what to study: programmes side by side, what matters to you, and the money plan.",
    canDo: [
      'Add programmes and compare them.',
      'Weigh what matters to you, and staying in Bangladesh against going abroad.',
      "Check your readiness for an Economics master's and plan the money.",
    ],
    connects: [{ text: 'A programme at Applying gets one Applications card.', to: '/mind/applications' }],
    keywords: 'masters programme compare university abroad readiness money',
  },
  {
    id: 'mind-mentors',
    room: 'Mind & Learning',
    path: '/mind/mentors',
    title: 'Mentors',
    purpose: 'Your mentors and referees, what you talked about, and who is writing which letter.',
    canDo: [
      'Add a mentor with their role, how to reach them and their letter status.',
      'Log each conversation: a talk, advice, or something they shared.',
      'Set a next follow-up date, with a reminder if you want one.',
    ],
    connects: [
      { text: 'Follow-ups reach Do First and the Calendar, and ring as reminders when turned on.', to: '/today' },
      { text: 'Letters for a specific application are linked from its card.', to: '/mind/applications' },
    ],
    keywords: 'mentor referee recommendation letter lor follow up professor supervisor',
  },
  {
    id: 'mind-research',
    room: 'Mind & Learning',
    path: '/mind/research',
    title: 'Research',
    purpose: 'Your active papers, and a fast inbox for research questions, datasets and papers you skim.',
    canDo: [
      'Track each paper: where the draft is, a bugs & to-fix checklist, target venues and feedback notes.',
      'Drop a half-baked idea in one line, with tags like Health, Development, Finance, Policy or Econometrics.',
      'Filter the bank by kind and tags, or search it.',
      'Move a finished paper to Completed; it stays there with its history.',
    ],
    connects: [
      { text: "Master's Compass points here for your research interests.", to: '/mind/compass' },
      { text: 'Quick capture (N or the + button) can drop a research idea from anywhere.' },
    ],
    keywords: 'research paper thesis idea dataset econometrics draft venue feedback bank inbox',
  },
  {
    id: 'mind-courses',
    room: 'Mind & Learning',
    path: '/mind/courses',
    title: 'Courses',
    purpose: 'Courses you are taking or want to take, with tags and notes.',
    canDo: [
      'Add courses with tags and notes; filter by tags.',
      'Keep only a few active. The rest wait on the Someday shelf.',
    ],
    connects: [{ text: 'How many can be active at once is in Settings → Learning.', to: '/settings' }],
    keywords: 'course online class tags someday learning',
  },
  {
    id: 'mind-ideas',
    room: 'Mind & Learning',
    path: '/mind/ideas',
    title: 'Debates & Ideas',
    purpose: 'Debates and talks you watch (Oxford Union, Intelligence Squared and others), and what they made you think.',
    canDo: [
      'Save a debate or talk with its link, speakers, motion and tags.',
      'Write the strongest argument for and against, your own counter, a steelman, and what changed your mind.',
    ],
    connects: [],
    keywords: 'debate idea argument motion talk oxford union steelman',
  },
  {
    id: 'mind-books',
    room: 'Mind & Learning',
    path: '/mind/books',
    title: 'Bookshelf',
    purpose: 'What you are reading, have read, and want to read.',
    canDo: [
      'Add books, track pages, and keep quotes and notes.',
      'Tap "Find cover" or "Find details" to ask Open Library (only when you tap), or upload your own cover.',
      'See genres and pages per week.',
    ],
    connects: [],
    keywords: 'book reading cover quotes pages genre library',
  },
  {
    id: 'mind-news',
    room: 'Mind & Learning',
    path: '/mind/news',
    title: 'News',
    purpose: 'A small daily mix of headlines from different lenses, plus Daily Stoic.',
    canDo: [
      'Read a mix of mostly your usual lens, one neutral and one other view.',
      'Save stories to Read Later.',
      'Paywalled sources show the headline only and link out.',
    ],
    connects: [{ text: 'Headlines refresh every few hours.' }],
    keywords: 'news headlines stoic read later lens',
  },

  // ── Faith ─────────────────────────────────────────────────────────────
  {
    id: 'faith',
    room: 'Faith',
    path: '/faith',
    title: 'Faith Today',
    purpose: "Today's prayers, Quran and fasting markers in one place.",
    canDo: ['Check in prayers.', "See today's Quran progress and whether today is a sunnah fast day."],
    connects: [{ text: 'A day mode with Period Mode lets prayer check-ins rest, with no streak effect (Settings → Day-Mode Templates).', to: '/settings' }],
    keywords: 'prayer salah today faith',
  },
  {
    id: 'faith-quran',
    room: 'Faith',
    path: '/faith/quran',
    title: 'Quran',
    purpose: 'Your Quran reading log, juz grid and khatm.',
    canDo: [
      'Log a reading in pages (decimals are fine) and minutes.',
      'Mark each juz as you finish it.',
      'Open Quran.com in a new tab.',
    ],
    connects: [{ text: 'Every entry ticks Reciting Quran for that day on its own.', to: '/goals/habits' }],
    keywords: 'quran pages juz khatm recite reading',
  },
  {
    id: 'faith-prayers',
    room: 'Faith',
    path: '/faith/prayers',
    title: 'Prayers',
    purpose: "Today's prayer times and the week's check-ins.",
    canDo: ['See prayer times worked out on your device.', 'Look back at this week.'],
    connects: [{ text: 'City and calculation method are in Settings → Prayer Times.', to: '/settings' }],
    keywords: 'prayer times salah fajr maghrib check in',
  },
  {
    id: 'faith-memorise',
    room: 'Faith',
    path: '/faith/memorise',
    title: 'Memorise',
    purpose: 'The 99 Names, what you say in every prayer, and your hifz pieces.',
    canDo: [
      'Mark Names and prayer recitations as learned.',
      'Add Quran pieces, move them through stages and log revisions.',
      'Follow today\'s rhythm: learn something new, or revise and perfect.',
    ],
    connects: [],
    keywords: 'hifz memorise 99 names asma ul husna revision',
  },
  {
    id: 'faith-duas',
    room: 'Faith',
    path: '/faith/duas',
    title: "Du'as",
    purpose: "Your du'a bank, shared with the Calm Sanctuary.",
    canDo: ["Read the du'a of the day.", "Add, edit and favourite du'as. Verify before relying on any of them."],
    connects: [{ text: "Also editable in Settings → Calm Sanctuary.", to: '/settings' }],
    keywords: 'dua supplication sanctuary',
  },
  {
    id: 'faith-dhikr',
    room: 'Faith',
    path: '/faith/dhikr',
    title: 'Dhikr',
    purpose: 'A tap counter for dhikr, with gentle targets.',
    canDo: ['Tap the circle to count; your phone buzzes softly at each target.', 'See the last seven days.'],
    connects: [],
    keywords: 'dhikr tasbih counter subhanallah',
  },
  {
    id: 'faith-fasting',
    room: 'Faith',
    path: '/faith/fasting',
    title: 'Fasting',
    purpose: 'Ramadan, Mondays and Thursdays, the white days, and the fasts you have kept.',
    canDo: ['Log a fast.', 'See which sunnah fast days are coming up.'],
    connects: [{ text: 'Hijri dates use your offset in Settings → Hijri Date.', to: '/settings' }],
    keywords: 'fast ramadan sawm white days ayyam al bid monday thursday',
  },
  {
    id: 'faith-reflections',
    room: 'Faith',
    path: '/faith/reflections',
    title: 'Faith Reflections',
    purpose: 'Reflections on an ayah, a lecture or a moment.',
    canDo: ['Write a reflection.'],
    connects: [{ text: 'They also appear in Heart → All My Writing.', to: '/heart/archive' }],
    keywords: 'reflection tadabbur',
  },

  // ── Courage & Clarity ─────────────────────────────────────────────────
  {
    id: 'courage',
    room: 'Courage & Clarity',
    path: '/courage',
    title: 'Dare & Do',
    purpose: 'Brave things, big and small, and the courage you built doing them.',
    canDo: [
      'Add a dare, rate the fear, and log how it went.',
      'Started counts as courage, and a Rejected dare earns a gold Badge of Courage.',
      'Watch XP, levels, the fear chart and your Wall of Courage grow.',
    ],
    connects: [],
    keywords: 'dare brave fear courage xp badge rejection',
  },
  {
    id: 'courage-decisions',
    room: 'Courage & Clarity',
    path: '/courage/decisions',
    title: 'Decision Desk',
    purpose: 'For thinking a decision through: options, what matters, and how you will feel later.',
    canDo: [
      'Rank your top 5 values; they become the first criteria of every new decision.',
      'Use the weighted matrix, the reversible-or-not check, 10/10/10 and regret.',
      "Read the istikhara du'a, and keep a decision journal to review later.",
      'For a favour, plan or commitment, run the Umbrella Check: am I giving away my umbrella, do I want this, will it protect or drain my peace? Then say yes or no, and see your pattern over time.',
    ],
    connects: [{ text: 'Review dates reach Do First on Today.', to: '/today' }],
    keywords: 'decision values matrix istikhara regret journal umbrella favour boundaries peace',
  },
  {
    id: 'courage-directions',
    room: 'Courage & Clarity',
    path: '/courage/directions',
    title: 'Life Directions',
    purpose: 'Bigger paths you are weighing, each with a decide-by date.',
    canDo: ['Write out each direction and when you want to decide.'],
    connects: [{ text: 'Decide-by dates reach Do First on Today.', to: '/today' }],
    keywords: 'life direction path career',
  },

  // ── Body, Home & Money ────────────────────────────────────────────────
  {
    id: 'body',
    room: 'Body, Home & Money',
    path: '/body',
    title: 'Body',
    purpose: 'Strength, energy and care: weight trend, skin, symptoms and energy.',
    canDo: [
      'Log weight. The 7-day average is the real story; single weigh-ins show faintly.',
      'Keep a skin journal and note symptoms and energy.',
      'Turn on measurements only if they help.',
    ],
    connects: [
      { text: 'Water, steps, mood and energy come from your check-in on Today.', to: '/today' },
      { text: 'Cycle phases show as soft bands behind the chart.', to: '/body/cycle' },
    ],
    keywords: 'weight body skin symptoms energy measurements',
  },
  {
    id: 'body-cycle',
    room: 'Body, Home & Money',
    path: '/body/cycle',
    title: 'Cycle',
    purpose: 'Your cycle dates, estimated phases and the patterns you notice.',
    canDo: ['Log period start dates.', 'See cycle-length history and patterns by phase.'],
    connects: [{ text: 'Period Mode (a day mode on Today) lets prayer check-ins rest gently.', to: '/today' }],
    keywords: 'period cycle phase menstrual',
  },
  {
    id: 'body-strength',
    room: 'Body, Home & Money',
    path: '/body/strength',
    title: 'Movement',
    purpose: 'Gym workouts, swims and progressive overload, without the bloat.',
    canDo: ['Run a gym session with a timer and log sets, reps and weight.', 'Log a swim: minutes, laps, pool length and technique focus, with a trend line.', 'Use the 10-minute floor on low days; it still counts.', 'See recent workouts and how your lifts grow.'],
    connects: [{ text: 'A workout counts for your habit when it is done.', to: '/goals/habits' }],
    keywords: 'workout gym exercise strength lifting movement swim pool laps',
  },
  {
    id: 'body-meals',
    room: 'Body, Home & Money',
    path: '/body/meals',
    title: 'Meals',
    purpose: 'Recipes and the week\'s meal plan.',
    canDo: ['Keep recipes with category, tags and steps.', 'Plan meals (one day at a time on a phone, the full week on a computer).', 'Tick off the meal-prep checklist.', 'Scale a recipe to what you have: type the grams of one ingredient and the rest follow.', 'Send a recipe\'s missing ingredients to this week\'s grocery list.'],
    connects: [{ text: 'The grocery list is made from this plan.', to: '/body/groceries' }],
    keywords: 'meal recipe plan cook prep protein',
  },
  {
    id: 'body-groceries',
    room: 'Body, Home & Money',
    path: '/body/groceries',
    title: 'Groceries',
    purpose: "The shopping list, made from this week's meals, minus what is already in the pantry.",
    canDo: ['Keep a pantry list.', 'Tick items as you shop.'],
    connects: [{ text: 'Comes from Meals; nothing to copy.', to: '/body/meals' }],
    keywords: 'grocery shopping list pantry',
  },
  {
    id: 'body-money',
    room: 'Body, Home & Money',
    path: '/body/money',
    title: 'Money',
    purpose: 'Your monthly plan, money in and out, savings and sadaqah.',
    canDo: [
      'Set the month\'s plan (it carries over from last month).',
      'Add spending, income and savings; quick add from anywhere with (+).',
      'See month by month, savings goals and a quiet space for giving.',
    ],
    connects: [{ text: 'Currency is in Settings → Body & Money.', to: '/settings' }],
    keywords: 'money budget spending saving sadaqah income allowance',
  },
  {
    id: 'body-declutter',
    room: 'Body, Home & Money',
    path: '/body/declutter',
    title: 'Declutter',
    purpose: 'Tidying jobs broken into small steps, done in rounds.',
    canDo: ['Add a job with steps and tick them.', 'Finish a round and start again later.', 'Send a step to Today.'],
    connects: [{ text: 'Steps sent to Today become tasks.', to: '/today' }],
    keywords: 'declutter tidy clean room',
  },
  {
    id: 'body-make',
    room: 'Body, Home & Money',
    path: '/body/make',
    title: 'Things to Make',
    purpose: 'Craft and making projects, from idea to done.',
    canDo: ['Move a project through Idea → Gathering materials → Making → Done.', 'Keep a materials checklist and tags.'],
    connects: [],
    keywords: 'make craft diy project materials',
  },

  // ── Heart ─────────────────────────────────────────────────────────────
  {
    id: 'heart',
    room: 'Heart',
    path: '/heart',
    title: 'Letters',
    purpose: 'Letters to people you love, to yourself, and to Future Fariha.',
    canDo: [
      'Write a letter with formatting, for someone and/or for yourself.',
      'Seal a letter to Future Fariha until its open-on date.',
    ],
    connects: [{ text: 'All letters also appear in All My Writing (sealed ones by title only).', to: '/heart/archive' }],
    keywords: 'letter future self seal write',
  },
  {
    id: 'heart-wellbeing',
    room: 'Heart',
    path: '/heart/wellbeing',
    title: 'Well-being',
    purpose: 'Small practices that rewire the day towards good.',
    canDo: ['Write 3 good things and savour them.', 'Do a connection check-in.', 'Note acts of kindness.', 'Tap any good thing, warm moment or kindness to add a line or a photo. These are your small lights.'],
    connects: [{ text: '"Show me a small light" on Home, on a Low-Battery day and in the Sanctuary picks one of these at random.' }],
    keywords: 'gratitude good things kindness connection wellbeing small lights memory jar photo',
  },
  {
    id: 'heart-reflections',
    room: 'Heart',
    path: '/heart/reflections',
    title: 'Reflections & Ramblings',
    purpose: 'Quick writing whenever you need it, as many times a day as you like.',
    canDo: ['Write a reflection or a rambling (press W from anywhere).', 'On a busy day, do the 1-tap check-in: one word (Calm, Tired, Foggy…) and a sentence or two. It counts as writing. It is on Today too.'],
    connects: [{ text: 'Each one appears in All My Writing, check-ins with their word as a badge.', to: '/heart/archive' }],
    keywords: 'reflection rambling journal write diary check in reaction thyself',
  },
  {
    id: 'heart-archive',
    room: 'Heart',
    path: '/heart/archive',
    title: 'All My Writing',
    purpose: 'One timeline of everything you have written: archive entries, reflections, ramblings, letters, Faith reflections and Notes from past me.',
    canDo: [
      'Filter by kind and tags; see On this day and Then & Now.',
      'While the Private Journal is unlocked, you can include private writing on this device.',
      'See where an imported piece came from (Word, Keep, Penzu, Thyself…) as a small badge.',
      'Pin a piece to Process Later, or jot a quick stub like "Unpack X when I have energy". They wait in a folded drawer at the top.',
    ],
    connects: [{ text: 'Old writing comes in through Bring in Writing.', to: '/heart/import' }],
    keywords: 'archive timeline writing history source badge process later unfinished pin',
  },
  {
    id: 'heart-import',
    room: 'Heart',
    path: '/heart/import',
    title: 'Bring in Writing',
    purpose: 'The one place to bring old writing in, from Word files and exports.',
    canDo: [
      'Pick files; they are read on your device.',
      'Check each piece before importing. Undated pieces get a best guess marked "date guessed".',
      'Mark pieces private to send them to the Private Journal.',
    ],
    connects: [{ text: 'Imported pieces land in All My Writing.', to: '/heart/archive' }],
    keywords: 'import word docx archive old writing',
  },

  // ── Private Journal ───────────────────────────────────────────────────
  {
    id: 'private',
    room: 'Private Journal',
    path: '/private',
    title: 'Private Journal',
    purpose: 'Writing only you can read. It is locked with your passphrase and encrypted on your device before it is saved.',
    canDo: [
      'Unlock with your passphrase (or a passkey), write, and lock again (Shift L).',
      'Set auto-lock, passkeys and print the recovery sheet.',
    ],
    connects: [{ text: 'Private writing never appears in search, insights or exports.' }],
    keywords: 'private journal vault encrypted lock passphrase secret',
  },

  // ── Settings ──────────────────────────────────────────────────────────
  {
    id: 'settings',
    room: 'Settings',
    path: '/settings',
    title: 'Settings',
    purpose: 'How Anchored looks, sounds and behaves for you, and keeping your data safe.',
    canDo: [
      'Pick a theme (one per room if you like), turn on Reduce effects, or let the theme follow the day.',
      'Set prayer times, the Hijri offset, reminders and closed-app push.',
      'From 2027, choose your planning nudges: tomorrow\'s Top 3 each night, the week ahead at the weekend, next month\'s goals two days before a month ends.',
      'Edit habits, day-mode templates, Calm Sanctuary quotes and du\'as.',
      'Back up, import, restore something you removed in the last 30 days, and sign out.',
    ],
    connects: [],
    keywords: 'settings theme reminders backup privacy prayer hijri',
  },
];

// Tools that are not a room: they live in the top bar or open from anywhere.
export const GUIDE_ANYWHERE = [
  { title: 'Search (Ctrl K or /)', text: 'Find anything you wrote, or run a command like "Weekly review" or "Theme: …".' },
  { title: 'Quick Add (N or +)', text: 'One line, sent straight where it belongs: a task, a thought, a rambling, a research idea, a rejection, a mentor note and more. Enter saves.' },
  { title: 'Calm Sanctuary (S)', text: 'Quotes, du\'as and soft sounds when you need a pause. Also: Pause & Redirect, the body map, small lights and Proof of Progress.' },
  { title: 'About This Page', text: 'The faint link at the foot of every page explains what that page is for.' },
  { title: 'Shutdown Ritual', text: 'Clock out at the end of the day and close open loops.' },
  { title: 'Keyboard Shortcuts (?)', text: 'Press ? to see every shortcut.' },
  { title: 'Fold Any Card', text: 'Tap a card\'s heading to fold it away. This device remembers it.' },
];

// "Where does this go?" Short answers to the most common question.
export const WHERE_DOES_IT_GO = [
  { thing: 'A task for today', place: 'Today → My Day (or press N)', to: '/today' },
  { thing: 'A meeting, appointment or personal plan', place: 'Calendar', to: '/calendar' },
  { thing: 'An exam date, mock score or real result', place: 'Mind → Prep & Tests', to: '/mind' },
  { thing: 'Something to apply for this year', place: 'Mind → Opportunities', to: '/mind/opportunities' },
  { thing: 'A programme or scholarship you are applying to', place: 'Mind → Applications', to: '/mind/applications' },
  { thing: 'A deadline for an application', place: 'On its Applications card (it reaches the Calendar on its own)', to: '/mind/applications' },
  { thing: 'A professor, referee or a talk you had with them', place: 'Mind → Mentors', to: '/mind/mentors' },
  { thing: 'A research question, dataset or paper you skimmed', place: 'Mind → Research (or N → Research idea)', to: '/mind/research' },
  { thing: 'A paper you are writing', place: 'Mind → Research → Paper & Research Tracker', to: '/mind/research' },
  { thing: 'A rejection', place: 'Courage & Clarity → Dare & Do (or N → Rejection)', to: '/courage' },
  { thing: 'A swim', place: 'Body → Movement', to: '/body/strength' },
  { thing: 'Comparing universities or programmes', place: "Mind → Master's Compass", to: '/mind/compass' },
  { thing: 'A course', place: 'Mind → Courses', to: '/mind/courses' },
  { thing: 'A book or a quote from it', place: 'Mind → Bookshelf', to: '/mind/books' },
  { thing: 'A new daily habit', place: 'Goals & Habits → Habits', to: '/goals/habits' },
  { thing: 'A goal for the year', place: 'Goals & Habits → Goals', to: '/goals' },
  { thing: 'Quran you read today', place: 'Faith → Quran', to: '/faith/quran' },
  { thing: "A du'a you want to keep", place: "Faith → Du'as", to: '/faith/duas' },
  { thing: 'Something brave you want to try', place: 'Courage → Dare & Do', to: '/courage' },
  { thing: 'A hard decision', place: 'Courage → Decision Desk', to: '/courage/decisions' },
  { thing: 'Weight, skin or energy', place: 'Body, Home & Money → Body', to: '/body' },
  { thing: 'Spending, savings or sadaqah', place: 'Body, Home & Money → Money', to: '/body/money' },
  { thing: 'A recipe or meal plan', place: 'Body, Home & Money → Meals', to: '/body/meals' },
  { thing: 'A quick thought or ramble', place: 'Heart → Reflections (or press W)', to: '/heart/reflections' },
  { thing: 'A letter to someone, or to Future Fariha', place: 'Heart → Letters', to: '/heart' },
  { thing: 'Old writing from Word files', place: 'Heart → Bring in Writing', to: '/heart/import' },
  { thing: 'Something only you should ever read', place: 'Private Journal', to: '/private' },
  { thing: 'A thought that is distracting you', place: 'Home → Parking Lot', to: '/' },
];

/** The guide entry for a page: the longest path that matches. */
export function guideFor(pathname = '/') {
  const p = pathname.replace(/\/+$/, '') || '/';
  let best = null;
  for (const g of GUIDE) {
    const hit = g.path === '/' ? p === '/' : p === g.path || p.startsWith(`${g.path}/`);
    if (hit && (!best || g.path.length > best.path.length)) best = g;
  }
  return best || GUIDE[0];
}

/** Entries whose words match every word of the query (case ignored). */
export function searchGuide(query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return GUIDE;
  return GUIDE.filter((g) => {
    const hay = [g.room, g.title, g.purpose, ...g.canDo, ...g.connects.map((c) => c.text), g.keywords].join(' ').toLowerCase();
    return words.every((w) => hay.includes(w));
  });
}

export function searchWhere(query) {
  const words = String(query || '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return WHERE_DOES_IT_GO;
  return WHERE_DOES_IT_GO.filter((w) => words.every((q) => `${w.thing} ${w.place}`.toLowerCase().includes(q)));
}
