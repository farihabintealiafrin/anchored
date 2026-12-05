// Heart templates: groups, prompts and lists only. Her letters, people and journals live in her account.

export const OPENING_LINE = 'Because I love quietly. But I think sometimes people need to be loved, and very loudly.';
export const LETTER_GROUPS = ['Family', 'Friends', 'Mentors', 'Future Self', 'Past Self'];
export const LETTER_STATUSES = ['Drafting', 'Ready', 'Sent', 'Kept private'];

// The 24 VIA character strengths; her top five start chosen and are editable.
export const VIA_STRENGTHS = [
  'Creativity', 'Curiosity', 'Judgment', 'Love of Learning', 'Perspective', 'Bravery', 'Perseverance', 'Honesty',
  'Zest', 'Love', 'Kindness', 'Social Intelligence', 'Teamwork', 'Fairness', 'Leadership', 'Forgiveness',
  'Humility', 'Prudence', 'Self-Regulation', 'Appreciation of Beauty', 'Gratitude', 'Hope', 'Humour', 'Spirituality',
];
export const TOP_STRENGTHS = ['Kindness', 'Love of Learning', 'Honesty', 'Curiosity', 'Perseverance'].map((name, i) => ({ seedKey: `strength-${i}`, name, order: i }));

export const MISWANTING = 'We are often wrong about what will make us happy. Time, people and gratitude beat things.';
export const CONNECTION_IDEAS = ['Reply to one message', 'Send a voice note to someone you miss', 'Ask someone how their day really was', 'Share something that made you smile'];

export const REFLECTION_PROMPTS = {
  daily: [
    'What felt heavy today, and what felt light?',
    'Where did I show up for myself today?',
    'What am I carrying that I can set down tonight?',
    'One moment I want to remember from today.',
    'What did my body need today, and did I listen?',
    'Who made today a little kinder?',
    'What would I tell a friend who had my day?',
  ],
  weekly: [
    'What did this week teach me about myself?',
    'Where did I grow, even a little?',
    'What do I want more of next week, and what less?',
    'Which small win am I proud of?',
    'What am I grateful for this week, honestly?',
  ],
};
export const RAMBLING_TAGS = ['Society', 'Media', 'Faith', 'Philosophy', 'Education', 'Self'];

export const ARCHIVE_THEMES = [
  'Faith & Inner Peace', 'Family & Gratitude', 'Academics & Career', 'Friendship & Boundaries', 'Love & Longing',
  'Self-Compassion', 'Society & Philosophy', 'Creative Ramblings', 'Health & Body',
];
export const ARCHIVE_SOURCES = ['Word', 'Google Docs', 'Penzu', 'Dabble Me', 'Google Keep', 'Thyself', 'Letters', 'Anchored'];
