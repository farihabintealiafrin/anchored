// Change the name or tagline here and the whole app follows.
export const APP_NAME = 'Anchored';
export const TAGLINE = 'A quiet place to come back to.';

// Gentle defaults. Everything here can be changed in Settings.
export const DEFAULT_SETTINGS = {
  name: '',
  defaultTheme: 'oxford',
  themePerRoom: { faith: 'fajr' },
  reduceEffects: false,
  followDay: false, // "Theme follows the day": Fajr Dawn → her day theme → Midnight after Maghrib
  followDayNight: 'midnight', // the night theme when following the day: 'midnight' or 'lightsout'
  followDayPause: null, // { date, theme } when she picks a theme by hand that day
  clockOutTime: '21:30',
  calm: {
    autoQuotes: true, // quotes drift on their own
    autoDuas: false,
    favQuotesOnly: false,
    favDuasOnly: false,
    breath: 'box', // 'box' (4-4-4-4) or '478'
    // Pause & Redirect: gentle, low-friction things to spin from. She edits this list herself.
    redirects: ['5 minutes of a course', 'Reply to 2 unread messages', 'Braid my hair', 'Make tea or a healthy snack', 'Read 3 pages of a non-fiction book'],
  },
  prayer: {
    city: 'Dhaka',
    latitude: 23.8103,
    longitude: 90.4125,
    method: 'Karachi',
    madhab: 'Hanafi',
  },
  hijriOffset: 0, // −1, 0 or +1 day, to match the local moon sighting
  hifz: { rhythm: 'everyOther', startedOn: null }, // memorisation rhythm (Faith → Memorise)
  ramadanMode: 'auto', // 'auto' (follows the Hijri month), 'on' or 'off'
  units: 'metric',
  currency: 'BDT',
  currencySymbol: '৳',
  proteinTarget: { min: 90, max: 110 },
  stepGoal: 7000,
  showMeasurements: false, // waist & hip are optional and hidden until she asks
  activeCourseCap: 3,
  readingGoal: null, // books this year; she sets it on the Bookshelf
  privacyBlur: false,
  privacyBlurMinutes: 3,
  autoLockMinutes: 5,
  news: {
    lens: {}, // sourceId → 'aligned' | 'neutral' | 'challenging' | 'off' (unset = neutral)
    perDay: 5, // about 3 from her usual lens, 1 neutral, 1 another view
  },
  plan: {
    links: { folder: '', doc: '', sheet: '' }, // her own Drive links (Opportunities), never in the repo
    focusDays: [0, 1, 2, 3, 4], // daytime days free for plan steps (evenings and weekends are classes)
    classDays: [],
    perWeek: 6, // plan steps in a week; Tier 1 always goes first
    pausedTiers: [], // tiers resting for now (the burnout rule); Tier 1 never rests
    quiet: [], // her own quiet periods { id, name, from, to, kind }
    calendarQuiet: true, // Ramadan, Eid, Ashura and Pohela Boishakh keep the plan light
  },
  reminders: {
    notify: false, // she turns on phone/computer notifications herself, per device permission
    prayers: false, // a gentle note before each of the five prayers
    prayerLeadMinutes: 10,
    clockOut: false, // a note 30 minutes before clock-out
    push: false, // closed-app push, once she has set up the anchored-push function
    // Planning nudges, from 1 January 2027: tomorrow's Top 3 each night, next week's Top 3 on
    // Saturday evening, next month's goals two days before the month ends (planAhead.js).
    planDay: true,
    planDayTime: '21:00',
    planWeek: true,
    planWeekDay: 6, // 0 = Sunday … 6 = Saturday
    planWeekTime: '20:00',
    planMonth: true,
    planMonthTime: '20:00',
    planFrom: '2027-01-01',
  },
};

export const BACKUP_REMINDER_DAYS = 7;
export const SOFT_DELETE_DAYS = 30;
