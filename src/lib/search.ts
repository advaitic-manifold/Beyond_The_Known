/** Subsequence match with bonuses for prefixes, word starts and consecutive letters. */
export function fuzzyScore(query: string, text: string): number | null {
  const q = query.trim().toLowerCase();
  if (!q) return 0;
  const t = text.toLowerCase();
  let score = 0, from = 0, previous = -2;
  for (const ch of q) {
    if (ch === ' ') continue;
    // Prefer the next word start if one exists, otherwise the next occurrence.
    let hit = -1;
    for (let i = t.indexOf(ch, from); i !== -1; i = t.indexOf(ch, i + 1)) {
      if (i === previous + 1) { hit = i; break; }
      if (i === 0 || t[i - 1] === ' ' || t[i - 1] === '-') { hit = i; break; }
    }
    if (hit === -1) hit = t.indexOf(ch, from);
    if (hit === -1) return null;
    if (hit === 0) score += 8;
    else if (t[hit - 1] === ' ' || t[hit - 1] === '-') score += 6;
    if (hit === previous + 1) score += 5;
    score += 1 - Math.min(hit - from, 20) * 0.05;
    previous = hit; from = hit + 1;
  }
  if (t.startsWith(q)) score += 20;
  else if (t.includes(` ${q}`) || t.includes(`-${q}`)) score += 10;
  else if (t.includes(q)) score += 2;
  return score - t.length * 0.01;
}

export function rankItems<T>(items: readonly T[], query: string, text: (item: T) => string): T[] {
  if (!query.trim()) return [...items];
  return items
    .map((item, order) => ({ item, order, score: fuzzyScore(query, text(item)) }))
    .filter((r): r is { item: T; order: number; score: number } => r.score !== null)
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .map((r) => r.item);
}
