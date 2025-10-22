export type DocKind = 'packing_list' | 'commercial_invoice' | 'unknown';

export function detectKind(text: string): DocKind {
  const t = text.toLowerCase();
  if (/(packing\s*list|packing\s*slip|picking\s*list)/.test(t)) return 'packing_list';
  if (/(commercial\s*invoice|pro\s*forma\s*invoice|invoice\b)/.test(t)) return 'commercial_invoice';
  return 'unknown';
}

export function findSections(allText: string): { kind: DocKind, start: number }[] {
  const markers: { kind: DocKind; regex: RegExp }[] = [
    { kind: 'packing_list', regex: /(packing\s*list|packing\s*slip)/gi },
    { kind: 'commercial_invoice', regex: /(commercial\s*invoice|pro\s*forma\s*invoice|\binvoice\b)/gi }
  ];
  const found: { kind: DocKind, start: number }[] = [];
  for (const m of markers) {
    let r: RegExpExecArray | null;
    while ((r = m.regex.exec(allText)) !== null) {
      found.push({ kind: m.kind, start: r.index });
    }
  }
  return found.sort((a,b)=>a.start-b.start);
}
