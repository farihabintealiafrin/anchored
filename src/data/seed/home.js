// Home templates: decluttering and life-admin jobs, and ideas for things to make.
// Templates only. Nothing personal: rename the steps to fit your own things.

const steps = (...list) => list.map((text, i) => ({ id: `s${i + 1}`, text, done: false }));

export const TIDY_AREAS = ['Digital', 'Phone & photos', 'Room & things', 'Papers & admin', 'Other'];

export const TIDY_JOBS = [
  {
    seedKey: 'tabs',
    title: 'Go through open tabs in every Chrome profile',
    area: 'Digital',
    howTo: 'For each tab: read it now, save it (bookmark folder, Bookshelf, a note), or close it. Most can simply close.',
    steps: steps('Chrome profile 1', 'Chrome profile 2', 'Chrome profile 3', 'Chrome profile 4'),
    repeat: 'monthly',
    notes: 'Tap a step to rename it to the profile’s name.',
    order: 1,
  },
  {
    seedKey: 'bookmarks',
    title: 'Clear the bookmarks bar',
    area: 'Digital',
    howTo: 'Keep only the sites you open every week on the bar. Everything else goes into a folder or away.',
    steps: steps('List what is pinned now', 'Keep up to 8 everyday sites on the bar', 'Move the rest into one “Later” folder', 'Delete links that no longer work', 'Do the same in each Chrome profile'),
    repeat: 'quarterly',
    notes: '',
    order: 2,
  },
  {
    seedKey: 'album',
    title: 'Organise and declutter the photo album',
    area: 'Phone & photos',
    howTo: 'Fifteen minutes at a time is plenty. Start with the newest month and work backwards.',
    steps: steps('Delete screenshots you no longer need', 'Delete duplicates and blurry shots', 'Make a few albums (family, notes & receipts, favourites)', 'Move favourites into their album', 'Back up the album'),
    repeat: 'monthly',
    notes: '',
    order: 3,
  },
];

export const MAKE_STATUSES = ['Idea', 'Gathering materials', 'Making', 'Done'];

export const MAKE_IDEAS = [
  {
    seedKey: 'weighted-blanket',
    title: 'Weighted blanket',
    status: 'Idea',
    forWhom: '',
    tags: ['DIY', 'Sewing'],
    materials: [
      { id: 'm1', text: 'Two pieces of cotton fabric, the blanket size', have: false },
      { id: 'm2', text: 'Glass beads or poly pellets for weight', have: false },
      { id: 'm3', text: 'Thread, pins, measuring tape', have: false },
    ],
    steps: 'Work out the weight you want first, then sew it as a grid of small pockets so the filling stays even.',
    notes: '',
    link: '',
    order: 1,
  },
  {
    seedKey: 'morse-bracelet',
    title: 'Morse code bracelets',
    status: 'Idea',
    forWhom: '',
    tags: ['DIY', 'Gift', 'Jewellery'],
    materials: [
      { id: 'm1', text: 'Two colours of beads (one for dots, one for dashes)', have: false },
      { id: 'm2', text: 'Spacer beads', have: false },
      { id: 'm3', text: 'Stretch cord or thread, and a clasp', have: false },
    ],
    steps: 'Choose a word, write it in Morse, then string dots and dashes with a spacer between letters.',
    notes: '',
    link: '',
    order: 2,
  },
  {
    seedKey: 'dua-card',
    title: "A du'a card",
    status: 'Idea',
    forWhom: '',
    tags: ['Gift', 'Faith', 'Paper'],
    materials: [
      { id: 'm1', text: 'Card stock', have: false },
      { id: 'm2', text: 'A fine pen', have: false },
      { id: 'm3', text: "The du'a, checked word for word", have: false },
    ],
    steps: "Pick a du'a from your Du'a bank, check its wording, write or print it neatly, and add a small note of your own.",
    notes: '',
    link: '',
    order: 3,
  },
];
