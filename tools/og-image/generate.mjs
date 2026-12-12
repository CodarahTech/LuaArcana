// Gera a imagem de compartilhamento (Open Graph / Twitter) 1200x630 a partir
// do poster da hero, com a logo horizontal clara por cima.
// Uso: node tools/og-image/generate.mjs [--copy <caminho-extra.jpg>]
import { Buffer } from 'node:buffer';
import { copyFile, mkdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const heroPath = path.join(root, 'src/assets/hero/hero-1600.webp');
const logoPath = path.join(root, 'assets/logo/logo-horizontal-clara.svg');
const outPath = path.join(root, 'public/og-image.jpg');

const WIDTH = 1200;
const HEIGHT = 630;
const MAX_BYTES = 300 * 1024;

function parseCopyArg(argv) {
  const i = argv.indexOf('--copy');
  if (i < 0 || i + 1 >= argv.length) {
    return '';
  }
  return argv[i + 1];
}

// Escurece a metade esquerda (onde fica a logo) para dar legibilidade.
const shadeSvg = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#0a0c14" stop-opacity="0.82"/>
      <stop offset="0.55" stop-color="#0a0c14" stop-opacity="0.45"/>
      <stop offset="1" stop-color="#0a0c14" stop-opacity="0.15"/>
    </linearGradient>
  </defs>
  <rect width="${WIDTH}" height="${HEIGHT}" fill="url(#g)"/>
</svg>`);

async function build(quality) {
  const base = await sharp(heroPath)
    .resize(WIDTH, HEIGHT, { fit: 'cover', position: 'centre' })
    .composite([{ input: shadeSvg, top: 0, left: 0 }])
    .toBuffer();

  const logo = await sharp(logoPath, { density: 300 })
    .resize({ width: 560 })
    .png()
    .toBuffer();
  const logoMeta = await sharp(logo).metadata();
  const left = 80;
  const top = Math.round((HEIGHT - logoMeta.height) / 2);

  return sharp(base)
    .composite([{ input: logo, left, top }])
    .jpeg({ quality, mozjpeg: true, progressive: true })
    .toBuffer();
}

let quality = 82;
let buffer = await build(quality);
while (buffer.length > MAX_BYTES && quality > 50) {
  quality -= 4;
  buffer = await build(quality);
}

await mkdir(path.dirname(outPath), { recursive: true });
await sharp(buffer).toFile(outPath);
const size = (await stat(outPath)).size;
console.log(`og-image: ${outPath} ${WIDTH}x${HEIGHT} quality=${quality} bytes=${size}`);

const copyTo = parseCopyArg(process.argv.slice(2));
if (copyTo) {
  await mkdir(path.dirname(copyTo), { recursive: true });
  await copyFile(outPath, copyTo);
  console.log(`copia: ${copyTo}`);
}
