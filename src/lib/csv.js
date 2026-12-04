// Turns records into CSV text (for "Export CSVs per module").
function cell(v) {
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
