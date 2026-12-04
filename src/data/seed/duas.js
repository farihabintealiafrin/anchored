// Du'as and short dhikr (templates; she can edit, add and delete her own).
// Every entry: verify before relying on this. Sources are given so she can check them.
export const VERIFY_NOTE = 'Verify before relying on this.';

const d = (seedKey, kind, arabic, transliteration, meaning, source) => ({ seedKey, kind, arabic, transliteration, meaning, source, verify: true });

export const DUAS = [
  d('zidni', 'dua', 'رَّبِّ زِدْنِي عِلْمًا', "Rabbi zidni 'ilma", 'My Lord, increase me in knowledge.', "Qur'an 20:114"),
  d('sharh', 'dua', 'رَبِّ اشْرَحْ لِي صَدْرِي وَيَسِّرْ لِي أَمْرِي', 'Rabbi-shrah li sadri wa yassir li amri', 'My Lord, expand for me my chest, and ease for me my task.', "Qur'an 20:25–26"),
  d('hasbunallah', 'dua', 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ', "Hasbunallahu wa ni'mal wakeel", 'Allah is sufficient for us, and He is the best disposer of affairs.', "Qur'an 3:173"),
  d('hamm', 'dua', 'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ', "Allahumma inni a'udhu bika minal-hammi wal-hazan", 'O Allah, I seek refuge in You from worry and grief.', 'Hadith, Bukhari'),
  d('hasanah', 'dua', 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', "Rabbana atina fid-dunya hasanatan wa fil-akhirati hasanatan wa qina 'adhaban-nar", 'Our Lord, give us good in this world and good in the Hereafter, and protect us from the punishment of the Fire.', "Qur'an 2:201"),
  d('yunus', 'dua', 'لَا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ', 'La ilaha illa anta subhanaka inni kuntu minaz-zalimin', 'There is no god but You; glory be to You. Indeed, I have been of the wrongdoers.', "Qur'an 21:87"),
  d('hasbiyallah', 'dua', 'حَسْبِيَ اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ عَلَيْهِ تَوَكَّلْتُ وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ', "Hasbiyallahu la ilaha illa huwa, 'alayhi tawakkaltu wa huwa rabbul-'arshil-'azim", 'Allah is sufficient for me; there is no god but Him. In Him I trust, and He is Lord of the Mighty Throne.', "Qur'an 9:129"),
  d('tuzigh', 'dua', 'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا', "Rabbana la tuzigh qulubana ba'da idh hadaytana", 'Our Lord, do not let our hearts swerve after You have guided us.', "Qur'an 3:8"),
  d('muqallib', 'dua', 'يَا مُقَلِّبَ الْقُلُوبِ ثَبِّتْ قَلْبِي عَلَى دِينِكَ', "Ya Muqallibal-qulub, thabbit qalbi 'ala dinik", 'O Turner of hearts, keep my heart firm upon Your religion.', 'Hadith, Tirmidhi'),
  d('ainni', 'dua', 'اللَّهُمَّ أَعِنِّي عَلَى ذِكْرِكَ وَشُكْرِكَ وَحُسْنِ عِبَادَتِكَ', "Allahumma a'inni 'ala dhikrika wa shukrika wa husni 'ibadatik", 'O Allah, help me to remember You, to thank You, and to worship You well.', 'Hadith, Abu Dawud'),
  d('faqir', 'dua', 'رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ', 'Rabbi inni lima anzalta ilayya min khayrin faqir', 'My Lord, I am truly in need of whatever good You send down to me.', "Qur'an 28:24"),
  d('parents', 'dua', 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا', "Rabbir-hamhuma kama rabbayani saghira", 'My Lord, have mercy on them both as they raised me when I was small.', "Qur'an 17:24"),
  d('hayyu', 'dua', 'يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ', 'Ya Hayyu ya Qayyum, bi rahmatika astaghith', 'O Ever-Living, O Sustainer, in Your mercy I seek relief.', 'Hadith, Tirmidhi'),
  d('rahmataka', 'dua', 'اللَّهُمَّ رَحْمَتَكَ أَرْجُو فَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ وَأَصْلِحْ لِي شَأْنِي كُلَّهُ لَا إِلَٰهَ إِلَّا أَنْتَ', "Allahumma rahmataka arju fala takilni ila nafsi tarfata 'ayn, wa aslih li sha'ni kullah, la ilaha illa ant", 'O Allah, it is Your mercy I hope for, so do not leave me to myself even for the blink of an eye, and set right all my affairs. There is no god but You.', 'Hadith, Abu Dawud'),
  d('sahl', 'dua', 'اللَّهُمَّ لَا سَهْلَ إِلَّا مَا جَعَلْتَهُ سَهْلًا وَأَنْتَ تَجْعَلُ الْحَزْنَ إِذَا شِئْتَ سَهْلًا', "Allahumma la sahla illa ma ja'altahu sahla, wa anta taj'alul-hazna idha shi'ta sahla", 'O Allah, nothing is easy except what You make easy, and You make the difficult easy if You will.', 'Hadith, Ibn Hibban'),
  d('zalamna', 'dua', 'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ', 'Rabbana zalamna anfusana wa in lam taghfir lana wa tarhamna lanakunanna minal-khasirin', 'Our Lord, we have wronged ourselves; if You do not forgive us and have mercy on us, we will surely be among the losers.', "Qur'an 7:23"),
  d('taqabbal', 'dua', 'رَبَّنَا تَقَبَّلْ مِنَّا إِنَّكَ أَنتَ السَّمِيعُ الْعَلِيمُ', "Rabbana taqabbal minna innaka antas-sami'ul-'alim", 'Our Lord, accept this from us. Indeed, You are the All-Hearing, the All-Knowing.', "Qur'an 2:127"),
  d('nafi', 'dua', 'اللَّهُمَّ إِنِّي أَسْأَلُكَ عِلْمًا نَافِعًا وَرِزْقًا طَيِّبًا وَعَمَلًا مُتَقَبَّلًا', "Allahumma inni as'aluka 'ilman nafi'an, wa rizqan tayyiban, wa 'amalan mutaqabbalan", 'O Allah, I ask You for beneficial knowledge, good provision, and deeds that are accepted.', 'Hadith, Ibn Majah'),
  d('afw', 'dua', 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', "Allahumma innaka 'afuwwun tuhibbul-'afwa fa'fu 'anni", 'O Allah, You are Pardoning and love to pardon, so pardon me.', 'Hadith, Tirmidhi'),
  d('bismillah-protect', 'dua', 'بِسْمِ اللَّهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ', "Bismillahil-ladhi la yadurru ma'asmihi shay'un fil-ardi wa la fis-sama'i wa huwas-sami'ul-'alim", 'In the name of Allah, with whose name nothing on earth or in heaven can cause harm, and He is the All-Hearing, the All-Knowing.', 'Hadith, Abu Dawud & Tirmidhi'),
  d('sabr', 'dua', 'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا', "Rabbana afrigh 'alayna sabran wa thabbit aqdamana", 'Our Lord, pour patience upon us and make our steps firm.', "Qur'an 2:250"),
  {
    ...d(
      'istikhara',
      'dua',
      'اللَّهُمَّ إِنِّي أَسْتَخِيرُكَ بِعِلْمِكَ، وَأَسْتَقْدِرُكَ بِقُدْرَتِكَ، وَأَسْأَلُكَ مِنْ فَضْلِكَ الْعَظِيمِ، فَإِنَّكَ تَقْدِرُ وَلَا أَقْدِرُ، وَتَعْلَمُ وَلَا أَعْلَمُ، وَأَنْتَ عَلَّامُ الْغُيُوبِ. اللَّهُمَّ إِنْ كُنْتَ تَعْلَمُ أَنَّ هَٰذَا الْأَمْرَ خَيْرٌ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاقْدُرْهُ لِي وَيَسِّرْهُ لِي ثُمَّ بَارِكْ لِي فِيهِ، وَإِنْ كُنْتَ تَعْلَمُ أَنَّ هَٰذَا الْأَمْرَ شَرٌّ لِي فِي دِينِي وَمَعَاشِي وَعَاقِبَةِ أَمْرِي فَاصْرِفْهُ عَنِّي وَاصْرِفْنِي عَنْهُ، وَاقْدُرْ لِيَ الْخَيْرَ حَيْثُ كَانَ ثُمَّ أَرْضِنِي بِهِ',
      "Allahumma inni astakhiruka bi 'ilmika, wa astaqdiruka bi qudratika, wa as'aluka min fadlikal-'azim. Fa innaka taqdiru wa la aqdir, wa ta'lamu wa la a'lam, wa anta 'allamul-ghuyub. Allahumma in kunta ta'lamu anna hadhal-amra khayrun li fi dini wa ma'ashi wa 'aqibati amri, faqdurhu li wa yassirhu li thumma barik li fih. Wa in kunta ta'lamu anna hadhal-amra sharrun li fi dini wa ma'ashi wa 'aqibati amri, fasrifhu 'anni wasrifni 'anhu, waqdur liyal-khayra haythu kana thumma ardini bih.",
      'Istikhara, the du\'a for guidance when choosing. O Allah, I ask You to guide me by Your knowledge, and to give me ability by Your power, and I ask You of Your great bounty. You are able and I am not; You know and I do not; You are the Knower of the unseen. O Allah, if You know this matter (name it) is good for me in my religion, my life and my end, then decree it for me, make it easy for me, and bless it for me. And if You know this matter is bad for me in my religion, my life and my end, then turn it away from me and turn me away from it, and decree for me what is good wherever it may be, and make me content with it.',
      'Hadith, Bukhari'
    ),
    long: true,
  },
  d('istirja', 'dhikr', 'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ', "Inna lillahi wa inna ilayhi raji'un", 'Indeed, we belong to Allah, and to Him we return.', "Qur'an 2:156"),
  d('subhanallah', 'dhikr', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah.', 'Dhikr'),
  d('alhamdulillah', 'dhikr', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise is for Allah.', 'Dhikr'),
  d('allahuakbar', 'dhikr', 'اللَّهُ أَكْبَرُ', 'Allahu akbar', 'Allah is the Greatest.', 'Dhikr'),
  d('tahlil', 'dhikr', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'La ilaha illallah', 'There is no god but Allah.', 'Dhikr'),
  d('istighfar', 'dhikr', 'أَسْتَغْفِرُ اللَّهَ', 'Astaghfirullah', 'I seek the forgiveness of Allah.', 'Dhikr'),
  d('hawqala', 'dhikr', 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'La hawla wa la quwwata illa billah', 'There is no might nor power except with Allah.', 'Hadith, Bukhari & Muslim'),
  d('bihamdihi', 'dhikr', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ سُبْحَانَ اللَّهِ الْعَظِيمِ', "SubhanAllahi wa bihamdihi, SubhanAllahil-'azim", 'Glory be to Allah and praise Him; glory be to Allah, the Magnificent.', 'Hadith, Bukhari'),
  d('salawat', 'dhikr', 'اللَّهُمَّ صَلِّ عَلَى مُحَمَّدٍ', "Allahumma salli 'ala Muhammad", 'O Allah, send blessings upon Muhammad.', 'Salawat'),
];

/** The du'a of the day, from whichever list is given (her own bank once it exists). */
export function duaOfTheDay(date = new Date(), list = DUAS) {
  if (!list.length) return null;
  const start = new Date(date.getFullYear(), 0, 0);
  const day = Math.floor((date - start) / 86400000);
  return list[day % list.length];
}
