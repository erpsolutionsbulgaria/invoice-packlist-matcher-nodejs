# ts-pdf-extractor-service

A minimal TypeScript service (and CLI) that extracts items from **packing lists** and **commercial invoices** contained in PDFs and returns normalized JSON.

## Features
- Upload one or more PDFs. If a file contains both documents, both sections are extracted.
- Heuristic parsing that finds headers, items, and totals.
- Returns a unified JSON schema matching your earlier example.
- HTTP service and CLI tool.
- Optional debug mode to return per-page raw text for troubleshooting.

> Note: This uses text extraction. For scanned PDFs, add OCR upstream (e.g., Tesseract) then feed the recognized text PDF here.

## Quick start

```bash
# 1) Install deps
npm install

# 2) Run in dev
npm run dev

# 3) Call the service
curl -F "files=@/path/to/your.pdf" http://localhost:8080/extract | jq .
```

Or use the CLI:

```bash
npm run cli -- /path/to/invoice.pdf /path/to/packing-list.pdf
```

## API

### `POST /extract`
- Content-Type: `multipart/form-data`
- Field name: `files` (repeatable)

Query params:
- `debug=1` — include `raw_text_by_file` with extracted per-page text.

Response (example):
```json
{
  "source_files": ["doc.pdf"],
  "packing_list": { "...": "..." },
  "invoice": { "...": "..." }
}
```

## Project structure
```
src/
  pdf/extractText.ts        # PDF text extraction (pdf-parse)
  parsers/
    detect.ts               # Detect document kind(s)
    packingList.ts          # Packing list parser
    invoice.ts              # Invoice parser
  index.ts                  # Orchestrator (multi-file, multi-section)
  server.ts                 # Express HTTP service
  cli.ts                    # CLI entry
```

## Notes & Limitations
- PDFs vary wildly. You may need to tweak the regexes in `parsers/` to fit your vendors.
- If columns don't parse, enable `?debug=1` and refine the patterns.
- For OCR pipelines, consider using `tesseract` or an external service to convert scans to PDF with embedded text before sending here.
```

# invoice-packlist-matcher-nodejs
