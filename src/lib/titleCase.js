// Title Case for words that work as a heading ("My exams" → "My Exams").
// Small joining words stay lower case unless they come first; words that already carry
// a capital (GRE, IELTS, LoR, SubhanAllah) are left exactly as they are. Anything that
// reads like a sentence (ends in . ? ! : or …, or has a comma) is left alone, so helper
// lines such as "Nothing coming up." keep their natural case.

const SMALL = new Set(['a', 'an', 'the', 'and', 'or', 'nor', 'but', 'of', 'in', 'on', 'at', 'to', 'for', 'by', 'with', 'from', 'as', 'per', 'vs', 'via', 'into', 'over']);

function capWord(word, first) {
  // Leave numbers, symbols and words she (or we) already capitalised on purpose.
  if (!/^[a-z]/.test(word) || /[A-Z]/.test(word)) return word;
  if (!first && SMALL.has(word)) return word;
  return word[0].toUpperCase() + word.slice(1);
}

export function titleCase(text) {
  if (typeof text !== 'string') return text;
  const t = text.trim();
  if (!t || /[.?!:,…]$/.test(t) || t.includes(',')) return text;
  let first = true;
  return text.replace(/[^\s/]+/g, (word) => {
    // Keep leading punctuation (quotes, brackets) in front of the word.
    const m = word.match(/^([^A-Za-z0-9]*)(.*)$/);
    const out = m[1] + capWord(m[2], first);
    if (/[A-Za-z0-9]/.test(word)) first = false;
    return out;
  });
}

/** Title-cases a heading's children when they are plain words; anything else is left as it is. */
export function headingText(children) {
  if (typeof children === 'string') return titleCase(children);
  if (Array.isArray(children)) return children.map((c) => (typeof c === 'string' ? titleCase(c) : c));
  return children;
}
