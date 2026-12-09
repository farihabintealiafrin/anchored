// Tags shared by courses and projects. Worked out from the records each time; never stored.

/** Every tag used across the records, sorted, without repeats (case-insensitive). */
export function allTags(records = []) {
  const seen = new Map();
  for (const r of records) for (const t of r?.tags || []) if (t && !seen.has(t.toLowerCase())) seen.set(t.toLowerCase(), t);
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}

/**
 * Records that match the chosen tags. No tags chosen → everything.
 * mode 'any': at least one chosen tag. mode 'all': every chosen tag.
 */
export function filterByTags(records = [], selected = [], mode = 'any') {
  if (!selected.length) return records;
  const want = selected.map((t) => t.toLowerCase());
  return records.filter((r) => {
    const has = new Set((r.tags || []).map((t) => t.toLowerCase()));
    return mode === 'all' ? want.every((t) => has.has(t)) : want.some((t) => has.has(t));
  });
}
