import { splitLines, tryParseNumber, toISODate } from '../utils';
import { InvoiceDoc, InvoiceItem, DocumentMeta } from '../types';

function parseHeader(lines: string[]): Partial<DocumentMeta> {
  const text = lines.join(' ');
  const meta: Partial<DocumentMeta> = { document_type: 'commercial_invoice' };
  const mInv = text.match(/(invoice\s*(no\.|number)\s*[:#]?\s*)([\w-]+)/i);
  if (mInv) meta.document_number = mInv[3];
  const mDate = text.match(/date\s*[:#]?\s*(\d{1,2}[.\/-]\d{1,2}[.\/-]\d{2,4}|\d{4}-\d{1,2}-\d{1,2})/i);
  if (mDate) meta.date = toISODate(mDate[1]);
  const mPO = text.match(/(po|purchase\s*order)\s*(no\.|number)?\s*[:#]?\s*([\w-]+)/i);
  if (mPO) meta.po_number = mPO[3];
  const curr = text.match(/currency\s*[:#]?\s*([A-Z]{3})/i);
  if (curr) meta.currency = curr[1].toUpperCase();
  const pay = text.match(/payment\s*terms\s*[:#]?\s*([A-Za-z0-9\s\-]+)/i);
  if (pay) meta.payment_terms = pay[1].trim();
  // Parties
  const sellerLine = lines.find(l => /seller|shipper|exporter/i.test(l));
  if (sellerLine) meta.seller = sellerLine.replace(/^(seller|shipper|exporter)[:\s-]*/i, '').trim();
  const buyerLine = lines.find(l => /buyer|consignee|bill\s*to/i.test(l));
  if (buyerLine) meta.buyer = buyerLine.replace(/^(buyer|consignee|bill\s*to)[:\s-]*/i, '').trim();
  return meta;
}

function locateItemsBlock(lines: string[]): number {
  const idx = lines.findIndex(l =>
    /(item|line)\s*#?\b.*(sku|part|code)?\b.*(description)\b.*(qty|quantity)\b.*(unit\s*price|price)/i.test(l)
  );
  return idx >= 0 ? idx : Math.max(0, lines.findIndex(l => /(unit\s*price|amount)/i.test(l)) - 1);
}

function parseItems(lines: string[], startIndex: number, currencyHint?: string): InvoiceItem[] {
  const items: InvoiceItem[] = [];
  for (let i = startIndex + 1; i < lines.length; i++) {
    const l = lines[i];
    if (/^total\b/i.test(l) || /(subtotal|tax|vat|grand\s*total)/i.test(l)) break;
    // Columns: line sku desc qty uom unit_price amount tax
    const m = l.match(
      /^(\d+)?\s*([A-Z0-9\-\.\/_]+)?\s+(.+?)\s+(\d+[\d,\.]*)\s*([A-Za-z]+)?\s+(\d+[\d,\.]*)(?:\s+(\d+[\d,\.]*))?/i
    );
    if (m) {
      const [, lineStr, sku, desc, qtyStr, uom, unitStr, amountStr] = m;
      const unit_price = tryParseNumber(unitStr);
      const qty = tryParseNumber(qtyStr);
      const line_total_excl_tax = amountStr ? tryParseNumber(amountStr) : (unit_price && qty ? unit_price * qty : undefined);
      items.push({
        line_no: lineStr ? parseInt(lineStr,10) : undefined,
        sku,
        description: desc?.trim(),
        quantity: qty,
        uom,
        unit_price,
        currency: currencyHint,
        line_total_excl_tax
      });
      continue;
    }
  }
  return items;
}

function parseTotals(lines: string[], currencyHint?: string): InvoiceDoc['totals'] {
  const t: InvoiceDoc['totals'] = { currency: currencyHint };
  const text = lines.join(' ');
  const sub = text.match(/subtotal\s*[:#]?\s*(\d+[\d,\.]*)/i);
  if (sub) t.subtotal_excl_tax = Number(sub[1].replace(/[,\s]/g,'').replace(',','.'));
  const tax = text.match(/(tax|vat)\s*(total)?\s*[:#]?\s*(\d+[\d,\.]*)/i);
  if (tax) t.tax_total = Number(tax[3].replace(/[,\s]/g,'').replace(',','.'));
  const ship = text.match(/shipping|freight\s*[:#]?\s*(\d+[\d,\.]*)/i);
  if (ship) t.shipping = Number(ship[1].replace(/[,\s]/g,'').replace(',','.'));
  const other = text.match(/(other\s*charges|handling)\s*[:#]?\s*(\d+[\d,\.]*)/i);
  if (other) t.other_charges = Number(other[2].replace(/[,\s]/g,'').replace(',','.'));
  const grand = text.match(/(grand\s*total|total\s*amount|amount\s*due)\s*[:#]?\s*(\d+[\d,\.]*)\s*([A-Z]{3})?/i);
  if (grand) {
    t.grand_total = Number(grand[2].replace(/[,\s]/g,'').replace(',','.'));
    if (grand[3]) t.currency = grand[3];
  }
  return t;
}

export function parseInvoice(text: string): InvoiceDoc {
  const lines = splitLines(text);
  const meta = parseHeader(lines);
  const start = locateItemsBlock(lines);
  const items = parseItems(lines, start, meta.currency);
  const totals = parseTotals(lines, meta.currency);
  return {
    document_metadata: { document_type: 'commercial_invoice', ...meta },
    items,
    totals
  };
}
