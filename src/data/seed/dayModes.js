// The five day modes, each with a sample time-block template. Templates only: she edits all of it.
// seedKey keeps seeds from duplicating across devices.
export const DAY_MODES = [
  {
    seedKey: 'nonFastingGym', key: 'nonFastingGym', name: 'Non-Fasting Gym', icon: '🏋️', order: 1,
    floorsOn: false, hidePrayers: false, softTheme: false, logsFast: false,
    blocks: [
      ['05:00', '05:45', 'Fajr, Quran, quiet start'],
      ['06:00', '07:00', 'Breakfast + slow morning'],
      ['07:00', '10:00', 'Deep study (Growth Zone)'],
      ['10:00', '12:30', 'Courses & applications'],
      ['12:30', '14:00', 'Dhuhr, lunch, rest'],
      ['14:00', '16:30', 'Lighter work & admin batch'],
      ['17:00', '18:15', 'Gym: strength training'],
      ['18:30', '20:30', 'Maghrib, dinner, family'],
      ['20:30', '21:30', 'Reading + shutdown ritual'],
    ],
  },
  {
    seedKey: 'fastingEveningGym', key: 'fastingEveningGym', name: 'Fasting + Evening Gym', icon: '🌙', order: 2,
    floorsOn: false, hidePrayers: false, softTheme: false, logsFast: true,
    blocks: [
      ['04:00', '04:40', 'Suhoor'],
      ['04:45', '05:45', 'Fajr, Quran, dhikr'],
      ['06:00', '10:00', 'Deep study while fresh'],
      ['10:00', '12:30', 'Courses & applications'],
      ['12:30', '15:30', 'Dhuhr, rest, gentle tasks'],
      ['15:30', '17:30', 'Reading & reflection'],
      ['17:30', '18:15', 'Iftar & Maghrib'],
      ['19:30', '20:30', 'Gym: lighter strength session'],
      ['20:30', '21:30', 'Shutdown ritual'],
    ],
  },
  {
    seedKey: 'fastingRest', key: 'fastingRest', name: 'Fasting Rest Day', icon: '🕊️', order: 3,
    floorsOn: false, hidePrayers: false, softTheme: false, logsFast: true,
    blocks: [
      ['04:00', '04:40', 'Suhoor'],
      ['04:45', '06:00', 'Fajr, Quran, dhikr'],
      ['07:00', '11:00', 'Study in short, kind blocks'],
      ['11:00', '15:00', 'Dhuhr, nap, rest'],
      ['15:00', '17:30', 'Reading, light admin'],
      ['17:30', '18:30', 'Iftar & Maghrib'],
      ['19:00', '21:30', 'Family, mobility stretch, shutdown'],
    ],
  },
  {
    seedKey: 'periodLowEnergy', key: 'periodLowEnergy', name: 'Period / Low-Energy Day', icon: '🌸', order: 4,
    floorsOn: true, hidePrayers: true, softTheme: true, logsFast: false,
    blocks: [
      ['07:00', '08:00', 'Slow wake-up, warm drink, open the curtains'],
      ['08:00', '09:00', 'Breakfast, dhikr and du’a'],
      ['09:00', '11:00', 'One small study step (the floor counts)'],
      ['11:00', '14:00', 'Rest, heat pad, gentle food'],
      ['14:00', '16:00', 'Reply to a few messages, read a page'],
      ['17:00', '17:15', '10-minute mobility + hip stretch'],
      ['19:00', '21:00', 'Cozy evening, early night'],
    ],
  },
  {
    seedKey: 'weeklyReview', key: 'weeklyReview', name: 'Weekly Review & Rest', icon: '🌿', order: 5,
    floorsOn: false, hidePrayers: false, softTheme: false, logsFast: false,
    blocks: [
      ['05:00', '06:00', 'Fajr, Quran'],
      ['08:00', '09:30', 'Weekly review'],
      ['09:30', '10:30', 'Plan next week’s Top 3'],
      ['10:30', '13:00', 'Meal prep & home reset'],
      ['13:00', '17:00', 'Rest, family, something fun'],
      ['20:00', '21:00', 'Letters or reflection'],
    ],
  },
];
