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
  'sagrada-madre-eucalipto-louro-e-cedro': [[], 'não identificada', ['verde-azulado']],
  'sagrada-madre-anis-canela-e-olibano': [[], 'não identificada', ['vinho']],
  'sagrada-madre-flores-de-lavanda-e-olibano': [[], 'não identificada', ['lavanda']],
  'sagrada-madre-rosas-e-olibano': [[], 'não identificada', ['rosa']],
  'sagrada-madre-salvia-branca': [[], 'não identificada', ['branco']],
  'sagrada-madre-mix-ervas-e-flores': [[], 'não identificada', ['lilás', 'verde-claro']],
};
const hash = (bytes) => createHash('sha256').update(bytes).digest('hex');

const INCENSOS = {
  'Incensos Lua Arcana': { total: 10, preco: 'R$ 18,00', centavos: 1800, status: 'referência CAT-T2' },
  'Incensos Naturais Artesanais': { total: 14, preco: 'R$ 18,00', centavos: 1800, status: 'a confirmar' },
};
const NOVAS_COLECOES = {
  'Palo Santo': { total: 2, categorias: ['purificacao'] },
  'Incensários e Castiçais': { total: 16, categorias: ['incensario', 'castical'] },
  'Tarots e Baralhos': { total: 8, categorias: ['baralho'] },
  Cristais: { total: 2, categorias: ['cristal'] },
};
const TOTAL = 52;
const SOB_CONSULTA = 'Sob consulta';
// Notas internas do catálogo: ficam no JSON de entrada e não vão para o site.
const INTERNOS = ['origemTexto', 'aConfirmar'];

function centavos(preco) {
  const match = /^R\$ (\d{1,3}(?:\.\d{3})*|\d+),(\d{2})$/.exec(preco);
  if (!match) {
    return undefined;
  }
  return Number(match[1].replaceAll('.', '')) * 100 + Number(match[2]);
}

function validarListaDeTextos(value, campo, slug) {
  if (value === undefined) {
    return;
  }
  if (!Array.isArray(value) || value.some((item) => typeof item !== 'string' || !item)) {
    throw new Error(`Campo inválido: ${campo} (${slug})`);
  }
}

/** Valida o produto e devolve preço em centavos e cores (só incensos). */
function validarProduto(product) {
  const incenso = INCENSOS[product.colecao];
  if (incenso) {
    const color = colors[product.slug];
    if (!color) {
      throw new Error('Produto, coleção ou slug inválido.');
    }
    const sagradaMadre = product.slug.startsWith('sagrada-madre-');
    let preco = incenso.preco;
    let cents = incenso.centavos;
    if (sagradaMadre && product.colecao === 'Incensos Naturais Artesanais') {
      preco = 'R$ 38,00';
      cents = 3800;
    }
    if (product.preco !== preco || product.categoria !== 'incenso') {
      throw new Error('Preço ou categoria inválido: ' + product.slug);
    }
    return {
      cents,
      cores: { vareta: color[0], ponta: color[1], embalagem: color[2], status: incenso.status },
    };
  }
  const colecao = NOVAS_COLECOES[product.colecao];
  if (!colecao) {
    throw new Error('Produto, coleção ou slug inválido.');
  }
  if (!colecao.categorias.includes(product.categoria) || Object.hasOwn(colors, product.slug) || Object.hasOwn(product, 'cores')) {
    throw new Error('Categoria ou cores inválidas: ' + product.slug);
  }
  if (product.preco === SOB_CONSULTA) {
    return { cents: null };
  }
  const cents = centavos(product.preco);
  if (!cents) {
    throw new Error('Preço inválido: ' + product.slug);
  }
  return { cents };
}

export async function generate() {
  const json = await readFile(path.join(input, 'catalogo.json'));
  const products = JSON.parse(json.toString('utf8'));
  if (!Array.isArray(products) || products.length !== TOTAL || new Set(products.map((p) => p.slug)).size !== TOTAL) {
    throw new Error(`São necessários ${TOTAL} slugs únicos.`);
  }
  const counts = Object.fromEntries(Object.keys({ ...INCENSOS, ...NOVAS_COLECOES }).map((nome) => [nome, 0]));
  const entries = [];
  const manifest = [];
  await mkdir(output, { recursive: true });
  for (const product of products) {
    if (!Object.hasOwn(counts, product.colecao) || !/^[a-z0-9-]+$/.test(product.slug)) {
      throw new Error('Produto, coleção ou slug inválido.');
    }
    counts[product.colecao] += 1;
    const { cents, cores } = validarProduto(product);
    for (const key of ['nome', 'linha', 'descricao', 'fonte', 'foto']) {
      if (typeof product[key] !== 'string' || !product[key]) {
        throw new Error('Campo inválido: ' + key);
      }
    }
    validarListaDeTextos(product.detalhes, 'detalhes', product.slug);
    validarListaDeTextos(product.aConfirmar, 'aConfirmar', product.slug);
    if (product.emEstoque !== undefined && typeof product.emEstoque !== 'boolean') {
      throw new Error('Estoque inválido: ' + product.slug);
    }
    if (product.unidades !== undefined && (!Number.isInteger(product.unidades) || product.unidades < 1)) {
      throw new Error('Quantidade inválida: ' + product.slug);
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
    let message = `Olá! Tenho interesse em ${product.nome} — ${product.colecao} — ${product.preco}.`;
    if (cents === null) {
      message = `Olá! Tenho interesse em ${product.nome} — ${product.colecao}.`;
    }
    const publico = Object.fromEntries(Object.entries(product).filter(([key]) => !INTERNOS.includes(key)));
    const entry = { ...publico, precoCentavos: cents };
    if (cores) {
      entry.cores = cores;
    }
    entries.push({ ...entry, whatsappUrl: `https://wa.me/556892627164?text=${encodeURIComponent(message)}`, arquivos: { avif: files.avif.name, webp: files.webp.name }, dimensoes: { largura: files.webp.width, altura: files.webp.height } });
    manifest.push({ slug: product.slug, source: product.foto, sourceSha256: hash(source), files });
  }
  for (const [nome, { total }] of Object.entries({ ...INCENSOS, ...NOVAS_COLECOES })) {
    if (counts[nome] !== total) {
      throw new Error('Distribuição de coleções inválida: ' + nome);
    }
  }
  const header = `// @ts-check\n/* global URL */\n// Gerado por tools/assets-generate/catalogo/generate.mjs.\n`;
  const data = `export const catalogo = ${JSON.stringify(entries, null, 2)};\n`;
  const map = `export const fotosCatalogo = {\n${entries.map((p) => `  '${p.slug}': { avif: new URL('../assets/generated/catalogo/${p.arquivos.avif}', import.meta.url).href, webp: new URL('../assets/generated/catalogo/${p.arquivos.webp}', import.meta.url).href },`).join('\n')}\n};\n`;
  const state = `/** @typedef {{ status: 'pronto' } | { status: 'erro', mensagem: string }} EstadoCatalogo */\n/** @returns {EstadoCatalogo} */\nexport function erroCatalogo() { return { status: 'erro', mensagem: 'Não foi possível carregar o catálogo.' }; }\n`;
  await mkdir(path.join(root, 'src/data'), { recursive: true });
  await writeFile(path.join(root, 'src/data/catalogo.js'), header + data + map + state);
  await mkdir(path.join(root, 'tools/manifests'), { recursive: true });
  await writeFile(path.join(root, 'tools/manifests/catalogo.json'), JSON.stringify({ encoder: 'sharp 0.34.5', quality: 75, maxWidth: 640, sourceJsonSha256: hash(json), produtos: manifest }, null, 2) + '\n');
  console.log(`catalogo: ${entries.length} produtos, ${manifest.length} fotos, ${manifest.length * 2} arquivos otimizados.`);
}
