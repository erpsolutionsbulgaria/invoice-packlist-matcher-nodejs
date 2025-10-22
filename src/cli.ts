#!/usr/bin/env ts-node
import { promises as fs } from 'fs';
import path from 'path';
import { extractFromBuffers } from './index';

async function main() {
  const files = process.argv.slice(2);
  if (!files.length) {
    console.error('Usage: npm run cli -- <file1.pdf> [file2.pdf ...]');
    process.exit(1);
  }
  const bufs = await Promise.all(files.map(async f => ({
    filename: path.basename(f),
    buffer: await fs.readFile(f)
  })));
  const result = await extractFromBuffers(bufs);
  // Remove raw text by default for CLI
  delete (result as any).raw_text_by_file;
  console.log(JSON.stringify(result, null, 2));
}
main().catch(err => {
  console.error(err);
  process.exit(1);
});
