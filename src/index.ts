import { extractPdfTextPerPage } from './pdf/extractText';
import { findSections, detectKind } from './parsers/detect';
import { parsePackingList } from './parsers/packingList';
import { parseInvoice } from './parsers/invoice';
import { ExtractionResult } from './types';

export async function extractFromBuffers(buffers: { filename: string, buffer: Buffer }[]): Promise<ExtractionResult> {
  const result: ExtractionResult = { source_files: buffers.map(b => b.filename), raw_text_by_file: {} };
  const packingDocs: any[] = [];
  const invoiceDocs: any[] = [];

  for (const file of buffers) {
    const pages = await extractPdfTextPerPage(file.buffer);
    result.raw_text_by_file![file.filename] = pages;

    const allText = pages.join('\n');
    const sections = findSections(allText);

    if (sections.length === 0) {
      // whole-file detection
      const kind = detectKind(allText);
      if (kind === 'packing_list') packingDocs.push(parsePackingList(allText));
      else if (kind === 'commercial_invoice') invoiceDocs.push(parseInvoice(allText));
      continue;
    }

    for (let i = 0; i < sections.length; i++) {
      const cur = sections[i];
      const nextStart = i < sections.length - 1 ? sections[i+1].start : allText.length;
      const text = allText.slice(cur.start, nextStart);
      if (cur.kind === 'packing_list') packingDocs.push(parsePackingList(text));
      if (cur.kind === 'commercial_invoice') invoiceDocs.push(parseInvoice(text));
    }
  }

  if (packingDocs.length === 1) result.packing_list = packingDocs[0];
  else if (packingDocs.length > 1) result.packing_list = packingDocs;

  if (invoiceDocs.length === 1) result.invoice = invoiceDocs[0];
  else if (invoiceDocs.length > 1) result.invoice = invoiceDocs;

  return result;
}
