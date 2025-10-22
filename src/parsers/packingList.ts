import { splitLines, tryParseNumber, toISODate } from '../utils';
import { PackingListDoc, PackingListItem, DocumentMeta } from '../types';

function parseHeader(lines: string[]): Partial<DocumentMeta> {
  const text = lines.join(' ');
  const meta: Partial<DocumentMeta> = { document_type: 'packing_list' };
  const mNo = text.match(/(packing\s*(list|slip)\s*(no\.|number)\s*[:#]?\s*)([\w-]+)/i);
  if (mNo) meta.document_number = mNo[4];
  const mDate = text.match(/date\s*[:#]?\s*(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}|\d{4}-\d{1,2}-\d{1,2})/i);
  if (mDate) meta.date = toISODate(mDate[1]);
  const mPO = text.match(/(po|purchase\s*order)\s*(no\.|number)?\s*[:#]?\s*([\w-]+)/i);
  if (mPO) meta.po_number = mPO[3];
  const mInc = text.match(/incoterms?\s*[:#]?\s*([A-Z]{3})/i);
  if (mInc) meta.incoterms = mInc[1].toUpperCase();
  // Seller / Buyer heuristics
  const sellerLine = lines.find(l => /seller|shipper|exporter/i.test(l));
  if (sellerLine) meta.seller = sellerLine.replace(/^(seller|shipper|exporter)[:\s-]*/i, '').trim();
  const buyerLine = lines.find(l => /buyer|consignee|customer/i.test(l));
  if (buyerLine) meta.buyer = buyerLine.replace(/^(buyer|consignee|customer)[:\s-]*/i, '').trim();
  return meta;
}

function locateItemsBlock(lines: string[]): number {
  const idx = lines.findIndex(l =>
    /(item|line)\s*#?\b.*(sku|part|code)?\b.*(description)\b.*(qty|quantity)\b/i.test(l)
  );
  return idx >= 0 ? idx : Math.max(0, lines.findIndex(l => /(qty|quantity)\s*(uom|unit)?/i.test(l)) - 1);
}

function parseItems(lines: string[], startIndex: number): PackingListItem[] {
  const items: PackingListItem[] = [];
  for (let i = startIndex + 1; i < lines.length; i++) {
    const l = lines[i];
    // stop at totals/footer
    if (/^total\b/i.test(l) || /(net|gross)\s*weight/i.test(l)) break;
    // Typical columns: line sku desc qty uom weight ...
    const m = l.match(
      /^(\d+)?\s*([A-Z0-9\-\.\/_]+)?\s+(.+?)\s+(\d+[\d,\.]*)\s*([A-Za-z]+)?(?:\s+(\d+(?:[\.,]\d+)?))?/i
    );
    if (m) {
      const [, lineStr, sku, desc, qtyStr, uom, weightStr] = m;
      items.push({
        line_no: lineStr ? parseInt(lineStr, 10) : undefined,
        sku,
        description: desc?.trim(),
        quantity: tryParseNumber(qtyStr),
        uom: uom,
        weight: weightStr ? { net_kg: tryParseNumber(weightStr) } : undefined
      });
      continue;
    }
    // HS code and packages:
    const hs = l.match(/hs\s*code\s*[:#]?\s*([0-9\.]+)/i);
    if (hs && items.length) items[items.length-1].hs_code = hs[1];
    const pkg = l.match(/(carton|box|pallet|ctn|pkg)\s*[:#]?\s*(\d+)/i);
    if (pkg && items.length) {
      items[items.length-1].packages = parseInt(pkg[2], 10);
      items[items.length-1].package_type = pkg[1];
    }
  }
  return items;
}

function parseTotals(lines: string[]): PackingListDoc['totals'] {
  const totals: PackingListDoc['totals'] = {};
  const text = lines.join(' ');
  const tq = text.match(/total\s*qty\s*[:#]?\s*(\d+)/i) || text.match(/total\s*quantity\s*[:#]?\s*(\d+)/i);
  if (tq) totals.total_quantity = parseInt(tq[1],10);
  const tp = text.match(/total\s*packages?\s*[:#]?\s*(\d+)/i);
  if (tp) totals.total_packages = parseInt(tp[1],10);
  const nw = text.match(/net\s*weight\s*[:#]?\s*(\d+(?:[\.,]\d+)?)/i);
  if (nw) totals.total_net_weight_kg = Number(nw[1].replace(',','.'));
  const gw = text.match(/gross\s*weight\s*[:#]?\s*(\d+(?:[\.,]\d+)?)/i);
  if (gw) totals.total_gross_weight_kg = Number(gw[1].replace(',','.'));
  return totals;
}

export function parsePackingList(text: string): PackingListDoc {
  const lines = splitLines(text);
  const meta = parseHeader(lines);
  const start = locateItemsBlock(lines);
  const items = parseItems(lines, start);
  const totals = parseTotals(lines);
  return {
    document_metadata: { document_type: 'packing_list', ...meta },
    items,
    totals
  };
}
