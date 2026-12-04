// Dhikr counter presets (templates; she can change targets, add her own, or remove these).
// Counts follow commonly reported narrations. Verify before relying on this.

const step = (key, arabic, transliteration, meaning, target, source) => ({ key, arabic, transliteration, meaning, target, source });

export const DHIKR_PRESETS = [
  {
    seedKey: 'morning', name: 'Morning adhkar', period: 'morning', order: 1,
    steps: [
      step('bihamdihi', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'SubhanAllahi wa bihamdihi', 'Glory be to Allah, and praise Him.', 100, 'Hadith, Muslim'),
      step('tahlil', 'لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَىٰ كُلِّ شَيْءٍ قَدِيرٌ', "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamd, wa huwa 'ala kulli shay'in qadir", 'There is no god but Allah alone, without partner. His is the dominion and His is the praise, and He has power over all things.', 10, 'Hadith, Abu Dawud'),
      step('salawat', 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', "Allahumma salli 'ala Muhammad", 'O Allah, send blessings upon Muhammad.', 10, 'Hadith, at-Tabarani'),
    ],
  },
  {
    seedKey: 'evening', name: 'Evening adhkar', period: 'evening', order: 2,
    steps: [
      step('kalimat', 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ', "A'udhu bi kalimatillahit-tammati min sharri ma khalaq", 'I seek refuge in the perfect words of Allah from the evil of what He has created.', 3, 'Hadith, Muslim'),
      step('bihamdihi', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'SubhanAllahi wa bihamdihi', 'Glory be to Allah, and praise Him.', 100, 'Hadith, Muslim'),
      step('salawat', 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', "Allahumma salli 'ala Muhammad", 'O Allah, send blessings upon Muhammad.', 10, 'Hadith, at-Tabarani'),
    ],
  },
  {
    seedKey: 'afterPrayer', name: 'After prayer', period: 'anytime', order: 3,
    steps: [
      step('subhanallah', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah.', 33, 'Hadith, Muslim'),
      step('alhamdulillah', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise is for Allah.', 33, 'Hadith, Muslim'),
      step('allahuakbar', 'اللَّهُ أَكْبَرُ', 'Allahu akbar', 'Allah is the Greatest.', 34, 'Hadith, Muslim'),
    ],
  },
  {
    seedKey: 'istighfar', name: 'Istighfar', period: 'anytime', order: 4,
    steps: [step('istighfar', 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', "Astaghfirullaha wa atubu ilayh", 'I seek the forgiveness of Allah and turn to Him in repentance.', 100, 'Hadith, Muslim')],
  },
  {
    seedKey: 'salawat', name: 'Salawat', period: 'anytime', order: 5,
    steps: [step('salawat', 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ وَعَلَى آلِ مُحَمَّدٍ', "Allahumma salli 'ala Muhammadin wa 'ala ali Muhammad", 'O Allah, send blessings upon Muhammad and the family of Muhammad.', 100, 'Salawat')],
  },
  {
    seedKey: 'free', name: 'Free count', period: 'anytime', order: 6,
    steps: [step('free', '', 'Any dhikr you like', 'Count freely, with no target.', 0, '')],
  },
];
