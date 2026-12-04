// Goal areas and example goals. Every example is marked "edit me": nothing here is about her.
export const GOAL_AREAS = ['Faith', 'Mind & Career', 'Body & Health', 'Heart & People', 'Money', 'Creativity', 'Character'];

export const EXAMPLE_GOALS = [
  { seedKey: 'g-faith', area: 'Faith', title: 'Example: a steadier relationship with the Quran (edit me)', editMe: true },
  { seedKey: 'g-mind', area: 'Mind & Career', title: 'Example: finish one course I care about (edit me)', editMe: true },
  { seedKey: 'g-body', area: 'Body & Health', title: 'Example: feel strong and energetic (edit me)', editMe: true },
  { seedKey: 'g-heart', area: 'Heart & People', title: 'Example: write more letters to people I love (edit me)', editMe: true },
  { seedKey: 'g-money', area: 'Money', title: 'Example: build a small savings cushion (edit me)', editMe: true },
  { seedKey: 'g-create', area: 'Creativity', title: 'Example: write and share one honest essay (edit me)', editMe: true },
  { seedKey: 'g-character', area: 'Character', title: 'Example: speak well of people, or stay quiet (edit me)', editMe: true },
];

// From her old Aims page.
export const LEARN_LIST = [
  { seedKey: 'l-typing', kind: 'learn', text: 'Touch typing' },
  { seedKey: 'l-office', kind: 'learn', text: 'MS Office & tools' },
  { seedKey: 'l-finance', kind: 'learn', text: 'Finance' },
  { seedKey: 'l-econ', kind: 'learn', text: 'Economics' },
  { seedKey: 'l-history', kind: 'learn', text: 'World history' },
  { seedKey: 'l-prayer', kind: 'learn', text: 'A prayer schedule' },
  { seedKey: 'l-sleep', kind: 'learn', text: 'A sleep schedule' },
  { seedKey: 'r-ill', kind: 'refrain', text: 'Talking ill of anyone' },
];

export const IDENTITY_EXAMPLES = [
  { seedKey: 'i-reader', text: 'I am a reader.', habitSeedKeys: ['reading'] },
  { seedKey: 'i-promises', text: 'I am someone who keeps promises to herself.', habitSeedKeys: ['deepStudy', 'sleepOnTime'] },
];

export const BUNDLE_EXAMPLES = {
  shouldDo: ['GRE Quant set', 'A Coursera module', 'Meal prep'],
  wantTo: ['An Oxford Union video', 'A favourite playlist', 'Iced black coffee'],
};
