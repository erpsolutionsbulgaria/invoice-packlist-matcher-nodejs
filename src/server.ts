import express from 'express';
import multer from 'multer';
import { extractFromBuffers } from './index';

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

app.get('/health', (_req, res) => res.json({ ok: true }));

app.post('/extract', upload.array('files', 12), async (req, res) => {
  try {
    const files = (req.files as Express.Multer.File[]) || [];
    if (!files.length) return res.status(400).json({ error: "No files uploaded. Use multipart/form-data with field name 'files'." });
    const buffers = files.map(f => ({ filename: f.originalname, buffer: f.buffer }));
    const out = await extractFromBuffers(buffers);
    // By default do not return raw_text_by_file; include when ?debug=1
    if (!('debug' in req.query)) delete (out as any).raw_text_by_file;
    res.json(out);
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: 'Extraction failed', details: err?.message });
  }
});

const port = process.env.PORT || 8080;
app.listen(port, () => {
  console.log(`PDF extractor service listening on http://localhost:${port}`);
});
