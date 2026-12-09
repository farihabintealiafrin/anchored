// The news sources Anchored reads. Public names and public feed addresses only.
// Her own feeling about each source ("my usual lens", "neutral ground", "another view")
// lives in her settings (settings.news.lens), never here.
//
// `feeds` are tried in order by scripts/fetch-news.mjs until one gives stories from the
// last few days (some official feeds are stale or refuse GitHub's servers).
// Where a paper publishes no feed of its own, a Google News search for that site stands in
// (`viaSearch: true`), and the headline links through Google News to the paper.
// `paywall: true` means the full story needs a subscription: Anchored shows the headline
// and links out, and never pretends to show the full text.

const googleNews = (site) =>
  `https://news.google.com/rss/search?q=site:${site}+when:2d&hl=en-US&gl=US&ceid=US:en`;

export const NEWS_REGIONS = [
  { id: 'world', label: 'World' },
  { id: 'bangladesh', label: 'Bangladesh' },
  { id: 'business', label: 'Business & markets' },
];

export const NEWS_SOURCES = [
  {
    id: 'dailystar',
    name: 'The Daily Star',
    region: 'bangladesh',
    home: 'https://www.thedailystar.net',
    feeds: ['https://www.thedailystar.net/frontpage/rss.xml', 'https://www.thedailystar.net/taxonomy/term/1/rss.xml', googleNews('thedailystar.net')],
  },
  {
    id: 'financialexpress',
    name: 'The Financial Express',
    region: 'bangladesh',
    home: 'https://thefinancialexpress.com.bd',
    feeds: [googleNews('thefinancialexpress.com.bd')],
    viaSearch: true,
  },
  {
    id: 'wsj',
    name: 'The Wall Street Journal',
    region: 'business',
    home: 'https://www.wsj.com',
    feeds: ['https://feeds.content.dowjones.io/public/rss/RSSWorldNews', 'https://feeds.content.dowjones.io/public/rss/RSSMarketsMain', googleNews('wsj.com')],
    paywall: true,
  },
  {
    id: 'reuters',
    name: 'Reuters',
    region: 'world',
    home: 'https://www.reuters.com',
    feeds: [googleNews('reuters.com')],
    viaSearch: true,
  },
  {
    id: 'cnn',
    name: 'CNN',
    region: 'world',
    home: 'https://edition.cnn.com',
    feeds: ['http://rss.cnn.com/rss/edition_world.rss', googleNews('cnn.com')],
  },
  {
    id: 'guardian',
    name: 'The Guardian',
    region: 'world',
    home: 'https://www.theguardian.com',
    feeds: ['https://www.theguardian.com/world/rss', googleNews('theguardian.com')],
  },
  {
    id: 'aljazeera',
    name: 'Al Jazeera',
    region: 'world',
    home: 'https://www.aljazeera.com',
    feeds: ['https://www.aljazeera.com/xml/rss/all.xml', googleNews('aljazeera.com')],
  },
  {
    id: 'bbc',
    name: 'BBC News',
    region: 'world',
    home: 'https://www.bbc.com/news',
    feeds: ['https://feeds.bbci.co.uk/news/world/rss.xml', googleNews('bbc.com')],
  },
  {
    id: 'investing',
    name: 'Investing.com',
    region: 'business',
    home: 'https://www.investing.com/news',
    feeds: ['https://www.investing.com/rss/news_25.rss', 'https://www.investing.com/rss/news_14.rss', googleNews('investing.com')],
  },
];

// The one quiet slot for the Stoics. Never part of the balanced mix.
export const STOIC_SOURCE = {
  id: 'dailystoic',
  name: 'Daily Stoic',
  region: 'stoic',
  home: 'https://dailystoic.com',
  feeds: ['https://dailystoic.com/feed/'],
};

export const ALL_FEED_SOURCES = [...NEWS_SOURCES, STOIC_SOURCE];

// Services built to show the same story from several sides. They are separate sites;
// Anchored only links to them (new tab).
export const WIDER_LENSES = [
  {
    name: 'Ground News',
    href: 'https://ground.news',
    note: 'Shows how outlets across the spectrum cover one story. Its "Blindspot" lists stories one side barely covers.',
  },
  { name: 'Ground News Blindspot', href: 'https://ground.news/blindspot', note: 'Stories your usual side may be missing.' },
  { name: 'AllSides', href: 'https://www.allsides.com/unbiased-balanced-news', note: 'Left, centre and right headlines on the same story, side by side.' },
  { name: 'AllSides media bias chart', href: 'https://www.allsides.com/media-bias/media-bias-chart', note: 'A starting point if you are unsure how to label a source.' },
];

// Her three lenses. Labels are hers to set per source; "off" hides a source.
export const LENSES = [
  { id: 'aligned', label: 'My usual lens', short: 'Your usual lens' },
  { id: 'neutral', label: 'Neutral ground', short: 'Neutral ground' },
  { id: 'challenging', label: 'Another view', short: 'Another view' },
  { id: 'off', label: 'Hide this source', short: 'Hidden' },
];

export function sourceById(id) {
  return ALL_FEED_SOURCES.find((s) => s.id === id) || null;
}
