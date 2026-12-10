import { URL } from 'node:url';
import { readFile, writeFile, rm } from 'node:fs/promises';
import { render } from '../dist/server/entry-server.js';

const page = new URL('../dist/index.html', import.meta.url);
const template = await readFile(page, 'utf8');
const marker = '<!--app-html-->';
if (!template.includes(marker)) {
  throw new Error('Marcador de pré-renderização ausente.');
}
await writeFile(
  page,
  template.replace(marker, () => render()),
);
await rm(new URL('../dist/server/', import.meta.url), { recursive: true });
console.log('Pré-renderizado: dist/index.html');
