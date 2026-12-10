import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const source = path.resolve(root, '../.maestri/entregas/catalogo');
const target = path.join(root, 'tools/inputs/catalogo');
const products = JSON.parse(await readFile(path.join(source, 'catalogo.json'), 'utf8'));
if (!Array.isArray(products) || products.length !== 18) {
  throw new Error('O catálogo precisa conter 18 produtos.');
}
const names = new Set(['catalogo.json']);
for (const product of products) {
  for (const name of [product.foto, ...product.fotos_extras]) {
    if (typeof name !== 'string' || path.basename(name) !== name || !name) {
      throw new Error('Nome de foto inválido.');
    }
    names.add(name);
  }
}
await mkdir(target, { recursive: true });
for (const name of [...names].sort()) {
  await copyFile(path.join(source, name), path.join(target, name));
}
console.log(`Importados ${products.length} produtos e ${names.size - 1} arquivos de imagem.`);
