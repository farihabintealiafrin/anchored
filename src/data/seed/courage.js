// Courage & Clarity templates. Ideas only: she edits, adds or removes any of them.

export const DARE_IDEAS = [
  { seedKey: 'email-professor', text: 'email a professor whose work I admire', area: 'Studies' },
  { seedKey: 'stretch-scholarship', text: 'apply for a stretch scholarship', area: 'Studies' },
  { seedKey: 'honest-essay', text: 'post an honest essay', area: 'Voice' },
  { seedKey: 'ask-in-room', text: 'ask a question in a room full of people', area: 'Voice' },
  { seedKey: 'unfinished-draft', text: 'submit a draft that still feels unfinished', area: 'Work' },
  { seedKey: 'ask-feedback', text: 'ask someone for honest feedback', area: 'Work' },
  { seedKey: 'timed-quant', text: 'try a hard Quant set under time', area: 'Studies' },
].map((d, i) => ({ ...d, order: i }));

// Suggestions for the values compass. Nothing is chosen for her.
export const VALUE_SUGGESTIONS = [
  'Faith', 'Family', 'Growth', 'Honesty', 'Freedom', 'Impact', 'Health', 'Learning', 'Kindness',
  'Security', 'Adventure', 'Service', 'Creativity', 'Independence', 'Peace', 'Excellence',
];

// Starting points for the life directions board, shown as one-tap suggestions only.
export const DIRECTION_SUGGESTIONS = ["MSc abroad", 'A job in Dhaka', 'Both: work first, then study'];
