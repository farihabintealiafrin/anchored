// Seed habits (templates). autoSource lets other logs tick a habit without double entry.
export const SEED_HABITS = [
  { seedKey: 'quran', name: 'Reciting Quran', icon: '📖', color: '#6b8f71', floorVersion: 'Read 3 ayahs', stack: { after: 'Fajr', will: 'read 3 ayahs' }, autoSource: 'quranLog', area: 'Faith' },
  { seedKey: 'prayers', name: '5 Prayers', icon: '🕌', color: '#8a5f8f', floorVersion: 'Pray, even if late', stack: { after: 'the adhan', will: 'make wudu' }, autoSource: 'prayerLog', excusedInPeriod: true, area: 'Faith' },
  { seedKey: 'strength', name: 'Strength Training', icon: '🏋️', color: '#b8893b', floorVersion: '10-minute mobility + hip stretch', stack: { after: 'Asr', will: 'change into gym clothes' }, autoSource: 'workout', area: 'Body & Health', frequency: { type: 'perWeek', times: 3 } },
  { seedKey: 'steps', name: 'Steps', icon: '👟', color: '#4f7360', floorVersion: 'A 5-minute walk', stack: { after: 'lunch', will: 'walk around the block' }, autoSource: 'steps', target: 7000, floorTarget: 2000, unit: 'steps', area: 'Body & Health' },
  { seedKey: 'water', name: 'Water', icon: '💧', color: '#5b8fb9', floorVersion: 'One glass now', stack: { after: 'each prayer', will: 'drink a glass of water' }, autoSource: 'water', target: 8, floorTarget: 3, unit: 'glasses', area: 'Body & Health' },
  { seedKey: 'journaling', name: 'Journaling', icon: '✍️', color: '#a0616a', floorVersion: 'One sentence', stack: { after: 'Isha', will: 'write one sentence' }, area: 'Heart & People' },
  { seedKey: 'deepStudy', name: 'Deep Study', icon: '🎓', color: '#3f5a8a', floorVersion: 'Open the course for 2 minutes', stack: { after: 'breakfast', will: 'open my study tab' }, area: 'Mind & Career' },
  { seedKey: 'reading', name: 'Reading', icon: '📚', color: '#8a5a2b', floorVersion: 'Read one page', stack: { after: 'getting into bed', will: 'read one page' }, area: 'Mind & Career' },
  { seedKey: 'sleepOnTime', name: 'Sleep on time', icon: '🌙', color: '#4b4f7a', floorVersion: 'Phone away 10 minutes earlier', stack: { after: 'the shutdown ritual', will: 'put my phone across the room' }, area: 'Body & Health' },
  { seedKey: 'typing', name: 'Touch typing', icon: '⌨️', color: '#6e5f73', floorVersion: 'One 2-minute drill', stack: { after: 'opening my laptop', will: 'do one typing drill' }, area: 'Mind & Career' },
];
