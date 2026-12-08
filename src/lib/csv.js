// Turns records into CSV text (for "Export CSVs per module").
// Pictures are kept in the JSON backup; a spreadsheet only says how many there are.
const isPicture = (v) => typeof v === 'string' && v.startsWith('data:image/');
function slim(v) {
  if (isPicture(v)) return '[picture]';
  if (Array.isArray(v) && v.some((x) => isPicture(x?.data))) return `${v.length} picture${v.length === 1 ? '' : 's'}`;
  if (v && typeof v === 'object' && isPicture(v.data)) return '[picture]';
  return v;
}

function cell(raw) {
  const v = slim(raw);
  if (v === null || v === undefined) return '';
  const s = typeof v === 'object' ? JSON.stringify(v) : String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(records) {
  if (!records.length) return '';
  const cols = [...new Set(records.flatMap((r) => Object.keys(r)))];
  const lead = ['id', 'createdAt', 'updatedAt'];
  cols.sort((a, b) => (lead.indexOf(a) + 1 || 99) - (lead.indexOf(b) + 1 || 99));
  const lines = [cols.join(',')];
  for (const r of records) lines.push(cols.map((c) => cell(r[c])).join(','));
  return lines.join('\r\n');
}
