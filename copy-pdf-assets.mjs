import { cp, mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';

const target = resolve('public/pdfjs');
await mkdir(target, { recursive: true });
for (const folder of ['cmaps', 'standard_fonts', 'wasm', 'iccs']) {
  await cp(resolve('node_modules/pdfjs-dist', folder), resolve(target, folder), { recursive: true, force: true });
}
