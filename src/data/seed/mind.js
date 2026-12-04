// Mind & Learning templates. Placeholders only: no fees, deadlines, requirements or links are
// invented. Everything is editable, and anything marked `verify` asks her to check the details.

export const PREP_APPS = [
  { seedKey: 'ielts', name: 'IELTS Writing Studio', url: '', notes: 'My app (repo: ielts-writing-band9-studio). Add the link when you have it.', status: 'In use', nextDeadline: '', order: 1 },
  { seedKey: 'gre', name: 'GRE Prep app', url: '', notes: '', status: 'In use', nextDeadline: '', order: 2 },
  { seedKey: 'claude', name: 'Claude Projects', url: '', notes: '', status: 'In use', nextDeadline: '', order: 3 },
];

const blankDocs = { SOP: false, CV: false, LORs: false, Transcripts: false, 'Test scores': false };

// The abroad options, as pipeline cards waiting to be researched.
export const SEED_APPLICATIONS = [
  { seedKey: 'stipendium', name: 'Stipendium Hungaricum', kind: 'scholarship', programmeSeed: 'stipendium' },
  { seedKey: 'lund', name: 'Lund University', kind: 'programme', programmeSeed: 'lund' },
  { seedKey: 'epog', name: 'EPOG-JM', kind: 'programme', programmeSeed: 'epog' },
  { seedKey: 'egei', name: 'EGEI', kind: 'programme', programmeSeed: 'egei' },
].map((a, i) => ({ ...a, stage: 'Researching', deadline: '', links: '', notes: 'Verify details on the official page.', docs: { ...blankDocs }, order: i }));

const placeholder = (seedKey, university, programmeName, location, order) => ({
  seedKey, university, programmeName, location, order, verify: true, status: 'Considering',
  country: '', city: '', field: location === 'Bangladesh' ? 'Economics' : '', degreeType: '', duration: '', mode: '', canWork: '',
  costBdt: '', funding: '', reqCgpa: '', reqTests: '', reqMaths: '', reqWork: '', intakes: '', deadline: '', thesis: '',
  researchAreas: '', alumni: '', link: '', verifiedOn: '', notes: '', ratings: {},
});

export const SEED_PROGRAMMES = [
  placeholder('nsu', 'North South University (NSU)', "Economics master's", 'Bangladesh', 1),
  placeholder('du', 'University of Dhaka', "Economics master's", 'Bangladesh', 2),
  placeholder('bd-other', '', 'Another Bangladesh option', 'Bangladesh', 3),
  placeholder('stipendium', 'Stipendium Hungaricum', '', 'Abroad', 4),
  placeholder('lund', 'Lund University', '', 'Abroad', 5),
  placeholder('epog', 'EPOG-JM', '', 'Abroad', 6),
  placeholder('egei', 'EGEI', '', 'Abroad', 7),
];

export const TEST_PLANS = [
  { seedKey: 'ielts', test: 'IELTS', examDate: '', targets: {}, notes: '' },
  { seedKey: 'gre', test: 'GRE', examDate: '', targets: {}, notes: '' },
];

export const TEST_SECTIONS = {
  IELTS: ['Overall', 'Listening', 'Reading', 'Writing', 'Speaking'],
  GRE: ['Total', 'Verbal', 'Quant', 'Writing'],
};

export const READINESS = [
  ['calculus', 'Maths refresher', 'Calculus'],
  ['linalg', 'Maths refresher', 'Linear algebra'],
  ['probstats', 'Maths refresher', 'Probability & statistics'],
  ['econometrics', 'Econometrics', 'Intro econometrics'],
  ['micro', 'Foundations', 'Microeconomics'],
  ['macro', 'Foundations', 'Macroeconomics'],
  ['stata', 'Tools', 'Stata'],
  ['r', 'Tools', 'R'],
  ['python', 'Tools', 'Python'],
].map(([seedKey, area, title], i) => ({ seedKey, area, title, done: false, courseId: null, note: '', order: i, quant: area === 'Maths refresher' }));

export const RESEARCH_SEEDS = [
  { seedKey: 'dev', kind: 'topic', title: 'Development economics', text: '', link: '' },
  { seedKey: 'islamic-finance', kind: 'topic', title: 'Islamic finance', text: '', link: '' },
  { seedKey: 'edu-gov', kind: 'topic', title: 'Education & governance', text: '', link: '' },
  { seedKey: 'behavioural', kind: 'topic', title: 'Behavioural economics', text: '', link: '' },
  { seedKey: 'paper', kind: 'project', title: 'My research paper project', text: '', link: '' },
];

export const COURSES = [
  { seedKey: 'wellbeing', title: 'The Science of Well-Being', platform: 'Coursera', provider: 'Yale', link: '', estHours: '', certificate: 'Not started', nextStep: 'Watch the first lecture for 15 minutes', status: 'active', order: 1 },
  { seedKey: 'stata-python', title: 'Stata or Python for economists', platform: 'Other', provider: '', link: '', estHours: '', certificate: 'Not started', nextStep: '', status: 'someday', order: 2 },
  { seedKey: 'finance-econ', title: 'A finance & economics course', platform: 'Other', provider: '', link: '', estHours: '', certificate: 'Not started', nextStep: '', status: 'someday', order: 3 },
];

export const BOOKS = [
  { seedKey: 'naked-stats', title: 'Naked Statistics', author: 'Charles Wheelan', genre: 'Statistics' },
  { seedKey: 'data-smart', title: 'Data Smart', author: 'John Foreman', genre: 'Data' },
  { seedKey: 'atomic-habits', title: 'Atomic Habits', author: 'James Clear', genre: 'Self-growth' },
  { seedKey: 'econ-book', title: '', author: '', genre: 'Economics', placeholder: true },
].map((b, i) => ({ ...b, shelf: 'want', favourite: false, shelves: [], pages: '', progressPages: 0, rating: 0, feeling: '', isbn: '', startDate: '', finishDate: '', cover: null, order: i }));

export const DEBATE_TAGS = ['Economics', 'Ethics', 'Philosophy', 'Religion', 'Tech', 'Epistemic bubbles', 'Media'];
