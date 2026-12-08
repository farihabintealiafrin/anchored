// Mind & Learning templates. Placeholders only: no fees or requirements are invented.
// Scholarship deadlines are public dates she asked us to look up: each one carries its source
// link and the day it was checked (`checkedOn`), and says "verify" because calls change every year.
// Everything is editable.

export const PREP_APPS = [
  { seedKey: 'ielts', name: 'IELTS Writing Studio', url: '', notes: 'My app (repo: ielts-writing-band9-studio). Add the link when you have it.', status: 'In use', nextDeadline: '', order: 1 },
  { seedKey: 'gre', name: 'GRE Prep app', url: '', notes: '', status: 'In use', nextDeadline: '', order: 2 },
  { seedKey: 'claude', name: 'Claude Projects', url: '', notes: '', status: 'In use', nextDeadline: '', order: 3 },
];

const blankDocs = { SOP: false, CV: false, LORs: false, Transcripts: false, 'Test scores': false };

const CHECKED = '2026-12-08';
const app = (seedKey, name, kind, intake, deadline, links, notes, extra = {}) => ({ seedKey, name, kind, intake, deadline, links: links.join('\n'), notes, checkedOn: CHECKED, ...extra });

// Researched on 8 December 2026. "Expected" dates are based on the previous cycle: confirm them.
export const APPLICATION_RESEARCH = [
  app('stipendium', 'Stipendium Hungaricum', 'scholarship', '2027', '2027-01-15',
    ['https://stipendiumhungaricum.hu/', 'https://stipendiumhungaricum.hu/news/application-is-on-for-the-2026-2027-stipendium-hungaricum-scholarship/'],
    'Expected deadline, not yet confirmed: last cycle closed 15 January 2026, 2 pm CET. Confirm on the official site when the 2027/28 call opens (usually mid-November). Bangladesh applies through its sending partner, which may set an earlier nomination date.'),
  app('lund', 'Lund University', 'programme', '2027', '2027-01-15',
    ['https://www.lusem.lu.se/study/application-and-admission/key-dates-and-deadlines-application', 'https://www.lunduniversity.lu.se/study/admission-degree-studies/scholarships-and-awards/lund-university-global-scholarship'],
    'Autumn 2027: apply on universityadmissions.se 16 Oct 2026 – 15 Jan 2027; supporting documents and fee by 1 Feb 2027; results 1 Apr 2027. Lund University Global Scholarship usually opens in early February (last cycle closed 16 Feb 2026).'),
  app('epog', 'EPOG-JM', 'programme', '2027', '2027-01-27',
    ['https://www.epog.eu/admission-and-scholarships/admission/'],
    'Erasmus Mundus Joint Master, 2027–2029 cohort: deadline 27 January 2027, 1 pm Paris time (official site). Some listing sites say 29 January; go by the official page.'),
  app('egei', 'EGEI', 'programme', '2027', '2027-02-28',
    ['https://www.master-egei.eu/how-to-apply/'],
    'Erasmus Mundus scholarship applications: 28 February 2027 (all countries). Self-funded and needing a visa: 30 March 2027. The platform opened 15 November 2026.'),
  app('si-sweden', 'SI Scholarship for Global Professionals (Sweden)', 'scholarship', '2027', '2027-01-15',
    ['https://si.se/en/apply/scholarships/swedish-institute-scholarships-for-global-professionals/', 'https://www.opportunitiesforafricans.com/swedish-institute-scholarships-2027-for-global-professionals-for-masters-level-studies-in-sweden/'],
    'Two steps: apply to the master\'s programme on universityadmissions.se by 15 January 2027, then the SI scholarship portal is open 8–24 February 2027 (closes 2:59 pm CET). Dates from a listing site because the SI page would not load here; check eligibility for Bangladesh on si.se.'),
  app('jj-wbgsp', 'Joint Japan/World Bank Graduate Scholarship', 'scholarship', '2027', '2027-02-26',
    ['https://www.worldbank.org/en/programs/scholarships/jj-wbgsp'],
    '2027 windows for developing-country nationals: 18 January – 26 February 2027, and 29 March – 21 May 2027 (official page). Needs an admission to one of their listed development programmes and work experience.'),
  app('turkiye', 'Türkiye Scholarships (Türkiye Burslari)', 'scholarship', '2027', '2027-02-20',
    ['https://www.turkiyeburslari.gov.tr/calendar'],
    'Expected: the official calendar says applications run 10 January – 20 February every year. Confirm the 2027 dates when the call is published.'),
  app('australia-awards', 'Australia Awards Scholarships (Bangladesh)', 'scholarship', '2028', '2027-04-30',
    ['https://australiaawardsbangladesh.org/', 'https://www.studyaustralia.gov.au/en/tools-and-resources/news/australia-awards-scholarships-applications-2027'],
    'Expected: the 2027-intake round ran 1 February – 30 April 2026 (2 pm AEST), so the 2028-intake round should run about 1 February – 30 April 2027. Check the Bangladesh intake page.'),
  app('chevening', 'Chevening Scholarship (UK)', 'scholarship', '2028', '',
    ['https://www.chevening.org/scholarship/bangladesh/', 'https://www.chevening.org/scholarships/application-timeline/'],
    'Applications for 2027/28 are closed. The next round (for 2028/29) should open in August 2027 and close in October 2027; the exact date goes on the Bangladesh page. Needs 2 years of work experience.'),
  app('commonwealth', "Commonwealth Master's Scholarship (UK)", 'scholarship', '2028', '',
    ['https://cscuk.fcdo.gov.uk/scholarships/commonwealth-masters-scholarship/'],
    'Bangladesh is eligible. The 2027/28 round closed 20 October 2026, so expect about mid-October 2027 for 2028/29. You are nominated through the national body in Bangladesh, which sets its own earlier deadline.'),
  app('daad-epos', 'DAAD EPOS (Germany, development-related master\'s)', 'scholarship', '2028', '',
    ['https://www.daad.de/en/information-services-for-higher-education-institutions/further-information-on-daad-programmes/epos/', 'https://static.daad.de/media/daad_de/pdfs_nicht_barrierefrei/in-deutschland-studieren-forschen-lehren/deadlines_2027_28.pdf'],
    'Deadlines differ by course and fall about a year before the start (many were August–October 2026 for 2027). The DAAD 2027/28 list includes MSc Development Economics at Göttingen, with its next intake in 2028. Usually needs 2 years of work experience.'),
];

// The abroad options, as pipeline cards. New cards (and empty fields of the first four) fill from the research above.
export const SEED_APPLICATIONS = APPLICATION_RESEARCH.map((a, i) => ({
  ...a,
  programmeSeed: ['stipendium', 'lund', 'epog', 'egei'].includes(a.seedKey) ? a.seedKey : undefined,
  stage: 'Researching',
  docs: { ...blankDocs },
  order: i,
}));

// The master list of documents most applications ask for. `appKey` links to each card's own checklist.
const doc = (seedKey, group, name, hint = '', appKey) => ({ seedKey, group, name, hint, appKey, done: false, notes: '' });
export const MASTER_DOC_GROUPS = ['Identity', 'Academic', 'Tests', 'Writing', 'References', 'Money & health'];
export const MASTER_DOCS = [
  doc('passport', 'Identity', 'Passport', 'Valid for the whole study period plus 6 months'),
  doc('nid', 'Identity', 'National ID or birth certificate'),
  doc('photos', 'Identity', 'Passport-size photos (digital and printed)'),
  doc('transcripts', 'Academic', 'Official transcripts', 'Sealed copies, and scans', 'Transcripts'),
  doc('degree', 'Academic', 'Degree certificate (or provisional certificate)'),
  doc('syllabi', 'Academic', 'Course descriptions or syllabi', 'Some European programmes ask for these'),
  doc('ielts', 'Tests', 'IELTS Test Report Form', 'Check how long scores stay valid (usually 2 years)', 'Test scores'),
  doc('gre', 'Tests', 'GRE score report', 'Only where a programme asks for it'),
  doc('cv', 'Writing', 'CV', 'Europass format for many EU programmes', 'CV'),
  doc('sop', 'Writing', 'Statement of purpose / motivation letter', 'One core draft, tailored per programme', 'SOP'),
  doc('proposal', 'Writing', 'Research proposal or study plan', 'Stipendium Hungaricum and some scholarships'),
  doc('sample', 'Writing', 'Writing sample', 'A paper or essay you are proud of'),
  doc('lors', 'References', 'Letters of recommendation (2–3)', 'Ask early; give referees 4+ weeks', 'LORs'),
  doc('work', 'References', 'Proof of work experience', 'Employer letters with dates (Chevening, EPOS)'),
  doc('funds', 'Money & health', 'Proof of funds / bank statement', 'For self-funded places and visas'),
  doc('fee', 'Money & health', 'Application fee receipts'),
  doc('medical', 'Money & health', 'Medical certificate', 'Stipendium Hungaricum asks for one'),
].map((d, i) => ({ ...d, order: i }));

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
