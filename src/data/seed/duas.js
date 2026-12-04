// A few du'as for the Today strip (Phase 4 and Phase 3 grow this into the full du'a bank).
// Every entry: verify before relying on this.
export const VERIFY_NOTE = 'Verify before relying on this.';

export const DUAS = [
  { seedKey: 'zidni', arabic: 'رَّبِّ زِدْنِي عِلْمًا', transliteration: "Rabbi zidni 'ilma", meaning: 'My Lord, increase me in knowledge.', source: 'Qur’an 20:114' },
  { seedKey: 'sharh', arabic: 'رَبِّ اشْرَحْ لِي صَدْرِي', transliteration: 'Rabbi-shrah li sadri', meaning: 'My Lord, expand for me my chest (ease my heart).', source: 'Qur’an 20:25' },
  { seedKey: 'hasbunallah', arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', transliteration: "Hasbunallahu wa ni'mal wakeel", meaning: 'Allah is sufficient for us, and He is the best disposer of affairs.', source: 'Qur’an 3:173' },
  { seedKey: 'hamm', arabic: 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ', transliteration: "Allahumma inni a'udhu bika minal hammi wal hazan", meaning: 'O Allah, I seek refuge in You from worry and grief.', source: 'Hadith (Bukhari)' },
];

export function duaOfTheDay(date = new Date(), list = DUAS) {
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date - start) / 86400000);
  return list[day % list.length];
}
