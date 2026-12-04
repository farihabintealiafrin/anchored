// Hijri date from the browser's own Umm al-Qura calendar. No network needed.
// `offset` is her Hijri adjustment in Settings (−1, 0 or +1 day), for when the local
// moon sighting differs from the calculated calendar. Every Hijri date goes through here.

const shifted = (date, offset) => {
  const n = Number(offset) || 0;
  if (!n) return date;
  const d = new Date(date);
  d.setDate(d.getDate() + n);
  return d;
};

export function hijriLabel(date = new Date(), offset = 0) {
  try {
    return new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(shifted(date, offset));
  } catch {
    return '';
  }
}

export function hijriParts(date = new Date(), offset = 0) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
    }).formatToParts(shifted(date, offset));
    const get = (t) => Number(parts.find((p) => p.type === t)?.value);
    return { day: get('day'), month: get('month'), year: get('year') };
  } catch {
    return null;
  }
}

export const HIJRI_OFFSETS = [-1, 0, 1];

/** "13 Rajab": the Hijri day and month name, with her adjustment. */
export function hijriDayMonth(date = new Date(), offset = 0) {
  try {
    const parts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long' }).formatToParts(shifted(date, offset));
    const get = (t) => parts.find((p) => p.type === t)?.value || '';
    return `${get('day')} ${get('month')}`.trim();
  } catch {
    return '';
  }
}
