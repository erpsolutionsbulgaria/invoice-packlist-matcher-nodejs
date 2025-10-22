import pdf from 'pdf-parse';

export async function extractPdfTextPerPage(buffer: Buffer): Promise<string[]> {
  const pages: string[] = [];
  const data = await pdf(buffer, {
    pagerender: (pageData) => {
      // Use built-in page render to text
      return pageData.getTextContent().then((tc: any) => {
        const text = tc.items.map((i: any) => i.str).join(' ');
        pages.push(text);
        return text;
      });
    }
  } as any);
  // Some versions don't call pagerender; fallback to overall text split.
  if (pages.length === 0 && data.text) {
    return data.text.split('\f').map(p => p.trim());
  }
  return pages;
}
