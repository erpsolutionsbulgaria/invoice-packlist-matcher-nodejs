export function tryParseNumber(s?: string): number | undefined {
  if (!s) return undefined;
  // Remove thousands separators and normalize decimal comma
  const cleaned = s.replace(/\s/g, '').replace(/(?<=\d),(?=\d{2}\b)/, '.').replace(/,/g, '');
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : undefined;
}

export function toISODate(s?: string): string | undefined {
  if (!s) return undefined;
  // Very tolerant DD/MM/YYYY or YYYY-MM-DD etc.
  const m1 = s.match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
  if (m1) {
    const [_, y, mo, d] = m1;
    return `${y}-${mo.padStart(2,'0')}-${d.padStart(2,'0')}`;
  }
  const m2 = s.match(/(\d{1,2})[\.-\/]?(\d{1,2})[\.-\/]?(\d{2,4})/);
  if (m2) {
    let [_, d, mo, y] = m2;
    if (y.length === 2) y = `20${y}`;
    return `${y}-${mo.padStart(2,'0')}-${d.padStart(2,'0')}`;
  }
  return undefined;
}

export function pick<T extends object>(obj: T, keys: (keyof T)[]): Partial<T> {
  const out: Partial<T> = {};
  for (const k of keys) {
    if (obj[k] !== undefined) out[k] = obj[k];
  }
  return out;
}

export function splitLines(text: string): string[] {
  return text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
}
