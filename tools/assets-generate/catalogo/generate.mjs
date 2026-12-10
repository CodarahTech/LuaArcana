import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const input = path.join(root, 'tools/inputs/catalogo');
const output = path.join(root, 'src/assets/generated/catalogo');
const colors = {
  'baunilha-black': [['caramelo'], 'bambu bege-amarelado', ['aqua']],
  'patchouli-e-ylang-ylang': [['malva'], 'malva', ['branco']],
  'laranja-e-cravo': [['canela', 'ocre'], 'bambu bege', ['aqua']],
  'figo-e-magnolia': [['oliva', 'marrom-claro'], 'bambu bege', ['branco']],
  'cha-verde-e-jasmim': [['salmão', 'terracota clara'], 'salmão', ['aqua']],
  'sete-ervas': [['oliva', 'amarelo-esverdeado'], 'bambu esverdeado', ['branco', 'aqua']],
  'sandalo-para-acalmar': [['bege-acinzentado', 'marrom-claro'], 'bambu bege', ['aqua']],
  'salvia-e-roma': [['palha'], 'bambu esverdeado', ['aqua']],
  'rosas-e-sandalo': [['rosa-chiclete'], 'rosa', ['aqua']],
  'pera-e-fresia': [['esmeralda', 'musgo'], 'verde', ['branco']],
  'laranja-pimenta': [['vermelho-alaranjado'], 'bambu natural', []],
  gardenia: [['amarelo vivo'], 'bambu natural', []],
  sandalo: [['marrom-escuro'], 'bambu natural', []],
  'noite-mistica': [['amarela', 'verde-oliva', 'marrom', 'magenta'], 'bambu natural', []],
  'palo-santo': [['marrom-dourado'], 'bambu natural', []],
  rosas: [['magenta', 'vinho'], 'bambu natural', []],
  'turmalina-negra': [['preta'], 'não identificada', []],
  'mil-flores': [['roxo-berinjela'], 'bambu natural', []],
};
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

export async function generate() {
  const json = await readFile(path.join(input, 'catalogo.json'));
  const products = JSON.parse(json.toString('utf8'));
  if (!Array.isArray(products) || products.length !== 18 || new Set(products.map((p) => p.slug)).size !== 18) {
    throw new Error('São necessários 18 slugs únicos.');
  }
  const counts = { 'Incensos Lua Arcana': 0, 'Incensos Naturais Artesanais': 0 };
  const entries = [];
  const manifest = [];
  await mkdir(output, { recursive: true });
  for (const product of products) {
    const color = colors[product.slug];
    if (!color || !Object.hasOwn(counts, product.colecao) || !/^[a-z0-9-]+$/.test(product.slug)) {
      throw new Error('Produto, coleção ou slug inválido.');
    }
    counts[product.colecao] += 1;
    const artesanal = product.colecao === 'Incensos Naturais Artesanais';
    let cents = 1500;
    let price = 'R$ 15,00';
    let status = 'referência CAT-T2';
    if (artesanal) {
      cents = 1800;
      price = 'R$ 18,00';
      status = 'a confirmar';
    }
    if (product.preco !== price || product.categoria !== 'incenso') {
      throw new Error('Preço ou categoria inválido: ' + product.slug);
    }
    for (const key of ['nome', 'linha', 'descricao', 'fonte', 'foto']) {
      if (typeof product[key] !== 'string' || !product[key]) {
        throw new Error('Campo inválido: ' + key);
      }
    }
    if (!Array.isArray(product.fotos_extras)) {
      throw new Error('fotos_extras inválido');
    }
    for (const name of [product.foto, ...product.fotos_extras]) {
      if (path.basename(name) !== name) {
        throw new Error('Caminho de imagem inválido');
      }
      await readFile(path.join(input, name));
    }
    const source = await readFile(path.join(input, product.foto));
    const files = {};
    for (const format of ['avif', 'webp']) {
      const filename = `${product.slug}.${format}`;
      const bytes = await sharp(source).rotate().resize({ width: 640, withoutEnlargement: true })[format]({ quality: 75 }).toBuffer();
      await writeFile(path.join(output, filename), bytes);
      const metadata = await sharp(bytes).metadata();
      files[format] = { name: filename, sha256: hash(bytes), bytes: bytes.length, width: metadata.width, height: metadata.height };
    }
    const message = `Olá! Tenho interesse em ${product.nome} — ${product.colecao} — ${product.preco}.`;
    entries.push({ ...product, precoCentavos: cents, cores: { vareta: color[0], ponta: color[1], embalagem: color[2], status }, whatsappUrl: `https://wa.me/556892627164?text=${encodeURIComponent(message)}`, arquivos: { avif: files.avif.name, webp: files.webp.name }, dimensoes: { largura: files.webp.width, altura: files.webp.height } });
    manifest.push({ slug: product.slug, source: product.foto, sourceSha256: hash(source), files });
  }
  if (counts['Incensos Lua Arcana'] !== 10 || counts['Incensos Naturais Artesanais'] !== 8) {
    throw new Error('Distribuição de coleções inválida.');
  }
  const header = `// @ts-check\n/* global URL */\n// Gerado por tools/assets-generate/catalogo/generate.mjs.\n`;
  const data = `export const catalogo = ${JSON.stringify(entries, null, 2)};\n`;
  const map = `export const fotosCatalogo = {\n${entries.map((p) => `  '${p.slug}': { avif: new URL('../assets/generated/catalogo/${p.arquivos.avif}', import.meta.url).href, webp: new URL('../assets/generated/catalogo/${p.arquivos.webp}', import.meta.url).href },`).join('\n')}\n};\n`;
  const state = `/** @typedef {{ status: 'pronto' } | { status: 'erro', mensagem: string }} EstadoCatalogo */\n/** @returns {EstadoCatalogo} */\nexport function erroCatalogo() { return { status: 'erro', mensagem: 'Não foi possível carregar o catálogo.' }; }\n`;
  await mkdir(path.join(root, 'src/data'), { recursive: true });
  await writeFile(path.join(root, 'src/data/catalogo.js'), header + data + map + state);
  await mkdir(path.join(root, 'tools/manifests'), { recursive: true });
  await writeFile(path.join(root, 'tools/manifests/catalogo.json'), JSON.stringify({ encoder: 'sharp 0.34.5', quality: 75, maxWidth: 640, sourceJsonSha256: hash(json), produtos: manifest }, null, 2) + '\n');
  console.log(`catalogo: ${entries.length} produtos, ${manifest.length} fotos, 36 arquivos otimizados.`);
}
