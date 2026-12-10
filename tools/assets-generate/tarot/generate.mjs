import { Buffer } from 'node:buffer';
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import sharp from 'sharp';
import { buildCardBackSvg } from './cardBack.mjs';
import { buildDeckSpec } from './deckSpec.mjs';

const execFileAsync = promisify(execFile);
const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(THIS_DIR, '../../..');
const INPUT_DIR = path.join(ROOT_DIR, 'tools/inputs/tarot');
const SOURCES_PATH = path.join(INPUT_DIR, 'sources.json');
const OUT_DIR = path.join(ROOT_DIR, 'src/assets/generated/tarot');
const DOM_DIR = path.join(OUT_DIR, 'dom');
const TOOL_MANIFEST_PATH = path.join(ROOT_DIR, 'tools/manifests/tarot.json');
const RUNTIME_MANIFEST_PATH = path.join(OUT_DIR, 'atlas-manifest.json');
const CARDS_DATA_PATH = path.join(OUT_DIR, 'cartas-dados.json');

const PARCHMENT_BG = { r: 244, g: 238, b: 224, alpha: 1 };
const WEBP_OPTS = { quality: 82, effort: 6 };

const TIERS = [
  {
    name: 'moderado',
    maxPageSize: 1024,
    cols: 6,
    rows: 4,
    spriteW: 136,
    spriteH: 236,
    extrude: 4,
    margin: 6,
    backW: 272,
    backH: 472,
  },
  {
    name: 'alto',
    maxPageSize: 2048,
    cols: 6,
    rows: 4,
    spriteW: 272,
    spriteH: 472,
    extrude: 8,
    margin: 12,
    backW: 544,
    backH: 944,
  },
];

function sha256(buffer) {
  return createHash('sha256').update(buffer).digest('hex');
}

function getKtx2File(page) {
  if (page.ktx2) {
    return page.ktx2.file;
  }
  return null;
}

function buildDescricao(card) {
  if (card.arcano === 'maior') {
    return `Arcano Maior ${card.numero}: ${card.nome}, edição Rider-Waite-Smith de 1909.`;
  }
  return `Arcano Menor: ${card.nome}, edição Rider-Waite-Smith de 1909.`;
}

function extrudeRgba(src, w, h, extrude) {
  const outW = w + extrude * 2;
  const outH = h + extrude * 2;
  const out = Buffer.alloc(outW * outH * 4);

  for (let oy = 0; oy < outH; oy += 1) {
    let sy = oy - extrude;
    if (sy < 0) {
      sy = 0;
    } else if (sy >= h) {
      sy = h - 1;
    }
    for (let ox = 0; ox < outW; ox += 1) {
      let sx = ox - extrude;
      if (sx < 0) {
        sx = 0;
      } else if (sx >= w) {
        sx = w - 1;
      }
      const srcIdx = (sy * w + sx) * 4;
      const dstIdx = (oy * outW + ox) * 4;
      out[dstIdx] = src[srcIdx];
      out[dstIdx + 1] = src[srcIdx + 1];
      out[dstIdx + 2] = src[srcIdx + 2];
      out[dstIdx + 3] = src[srcIdx + 3];
    }
  }

  return { data: out, width: outW, height: outH };
}

async function detectKtxBinary() {
  const bin = process.env.KTX_BIN || 'ktx';
  try {
    const { stdout } = await execFileAsync(bin, ['--version']);
    return { available: true, bin, version: stdout.trim() };
  } catch {
    return {
      available: false,
      bin,
      version: null,
      note: 'KTX-Software ktx 4.4.2 nao encontrado no PATH; KTX2 pendente.',
    };
  }
}

async function loadAndVerifyInputs(deck) {
  if (!existsSync(SOURCES_PATH)) {
    throw new Error(
      'Insumos nao encontrados em tools/inputs/tarot/sources.json. Execute node tools/assets-generate/tarot/fetch.mjs primeiro.',
    );
  }
  const rawSources = JSON.parse(await readFile(SOURCES_PATH, 'utf8'));
  const byId = new Map(rawSources.cards.map((entry) => [entry.id, entry]));
  const verified = new Map();

  for (const card of deck) {
    const entry = byId.get(card.id);
    if (!entry) {
      throw new Error(`Carta ausente em sources.json: ${card.id}`);
    }
    const absPath = path.join(ROOT_DIR, entry.localFile);
    if (!existsSync(absPath)) {
      throw new Error(`Arquivo local ausente: ${entry.localFile}`);
    }
    const buffer = await readFile(absPath);
    const hash = sha256(buffer);
    if (hash !== entry.sha256) {
      throw new Error(`SHA-256 divergente para ${entry.localFile}`);
    }
    verified.set(card.id, { buffer, entry });
  }

  return { rawSources, verified };
}

async function generateDomVariants(deck, verified) {
  const domEntries = {};
  for (const card of deck) {
    const { buffer } = verified.get(card.id);
    const outFile = `dom/${card.id}.webp`;
    const outAbs = path.join(OUT_DIR, outFile);
    const { data, info } = await sharp(buffer)
      .resize({ width: 360 })
      .webp(WEBP_OPTS)
      .toBuffer({ resolveWithObject: true });
    await writeFile(outAbs, data);
    domEntries[card.id] = {
      file: outFile,
      width: info.width,
      height: info.height,
      bytes: data.length,
      sha256: sha256(data),
    };
  }
  return domEntries;
}

async function generateCardBacks() {
  const svg = buildCardBackSvg();
  const svgBuffer = Buffer.from(svg, 'utf8');
  const svgPath = path.join(OUT_DIR, 'verso.svg');
  await writeFile(svgPath, svgBuffer);

  const outputs = {
    svg: {
      file: 'verso.svg',
      bytes: svgBuffer.length,
      sha256: sha256(svgBuffer),
    },
  };

  const domWebp = await sharp(svgBuffer).resize(360, 622).webp(WEBP_OPTS).toBuffer();
  await writeFile(path.join(OUT_DIR, 'verso-dom.webp'), domWebp);
  outputs.dom = {
    file: 'verso-dom.webp',
    width: 360,
    height: 622,
    bytes: domWebp.length,
    sha256: sha256(domWebp),
  };

  for (const tier of TIERS) {
    const fileName = `verso-${tier.name}.webp`;
    const buffer = await sharp(svgBuffer).resize(tier.backW, tier.backH).webp(WEBP_OPTS).toBuffer();
    await writeFile(path.join(OUT_DIR, fileName), buffer);
    outputs[tier.name] = {
      file: fileName,
      width: tier.backW,
      height: tier.backH,
      bytes: buffer.length,
      sha256: sha256(buffer),
    };
  }

  return outputs;
}

async function encodeOptionalKtx2(ktxInfo, pngBuffer, ktxPath) {
  if (!ktxInfo.available) {
    return null;
  }
  const tmpPng = ktxPath.replace(/\.ktx2$/, '.tmp.png');
  await writeFile(tmpPng, pngBuffer);
  await execFileAsync(ktxInfo.bin, [
    'create',
    '--format',
    'R8G8B8A8_SRGB',
    '--encode',
    'uastc',
    '--zstd',
    '18',
    '--generate-mipmap',
    tmpPng,
    ktxPath,
  ]);
  const { unlink } = await import('node:fs/promises');
  await unlink(tmpPng);
  const ktxBuf = await readFile(ktxPath);
  return {
    file: path.basename(ktxPath),
    bytes: ktxBuf.length,
    sha256: sha256(ktxBuf),
  };
}

async function generateAtlasTier(tier, deck, verified, ktxInfo, backInfo) {
  const perPage = tier.cols * tier.rows;
  const pageCount = Math.ceil(deck.length / perPage);
  const cellW = tier.spriteW + tier.extrude * 2 + tier.margin * 2;
  const cellH = tier.spriteH + tier.extrude * 2 + tier.margin * 2;
  const pageW = tier.cols * cellW;
  const pageH = tier.rows * cellH;
  if (pageW > tier.maxPageSize || pageH > tier.maxPageSize) {
    throw new Error(`Pagina ${tier.name} excede limite ${tier.maxPageSize}px: ${pageW}x${pageH}`);
  }

  const pages = [];
  const cards = [];
  let totalWebpBytes = backInfo.bytes;
  let totalKtx2Bytes = 0;

  for (let p = 0; p < pageCount; p += 1) {
    const slice = deck.slice(p * perPage, (p + 1) * perPage);
    const composites = [];

    for (let idx = 0; idx < slice.length; idx += 1) {
      const card = slice[idx];
      const col = idx % tier.cols;
      const row = Math.floor(idx / tier.cols);
      const { buffer } = verified.get(card.id);

      const { data: rawSprite } = await sharp(buffer)
        .resize(tier.spriteW, tier.spriteH, { fit: 'contain', background: PARCHMENT_BG })
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const extruded = extrudeRgba(rawSprite, tier.spriteW, tier.spriteH, tier.extrude);
      const left = col * cellW + tier.margin;
      const top = row * cellH + tier.margin;

      composites.push({
        input: extruded.data,
        raw: { width: extruded.width, height: extruded.height, channels: 4 },
        left,
        top,
      });

      cards.push({
        id: card.id,
        pagina: p,
        x: left + tier.extrude,
        y: top + tier.extrude,
        largura: tier.spriteW,
        altura: tier.spriteH,
      });
    }

    const baseCanvas = sharp({
      create: {
        width: pageW,
        height: pageH,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    }).composite(composites);

    const webpFile = `atlas-${tier.name}-p${p}.webp`;
    const webpBuffer = await baseCanvas.clone().webp(WEBP_OPTS).toBuffer();
    await writeFile(path.join(OUT_DIR, webpFile), webpBuffer);
    totalWebpBytes += webpBuffer.length;

    let ktx2Meta = null;
    if (ktxInfo.available) {
      const pngBuffer = await baseCanvas.clone().png().toBuffer();
      ktx2Meta = await encodeOptionalKtx2(
        ktxInfo,
        pngBuffer,
        path.join(OUT_DIR, `atlas-${tier.name}-p${p}.ktx2`),
      );
      totalKtx2Bytes += ktx2Meta.bytes;
    }

    pages.push({
      pagina: p,
      file: webpFile,
      ktx2: ktx2Meta,
      width: pageW,
      height: pageH,
      bytes: webpBuffer.length,
      sha256: sha256(webpBuffer),
    });
  }

  return {
    maxPageSize: tier.maxPageSize,
    cellWidth: cellW,
    cellHeight: cellH,
    extrude: tier.extrude,
    margin: tier.margin,
    totalWebpBytes,
    totalKtx2Bytes,
    back: backInfo,
    pages,
    cards,
  };
}

export async function generate() {
  await mkdir(OUT_DIR, { recursive: true });
  await mkdir(DOM_DIR, { recursive: true });
  await mkdir(path.dirname(TOOL_MANIFEST_PATH), { recursive: true });

  const deck = buildDeckSpec();
  const { rawSources, verified } = await loadAndVerifyInputs(deck);
  const ktxInfo = await detectKtxBinary();

  const backs = await generateCardBacks();
  const dom = await generateDomVariants(deck, verified);

  const tiersOut = {};
  for (const tier of TIERS) {
    tiersOut[tier.name] = await generateAtlasTier(tier, deck, verified, ktxInfo, backs[tier.name]);
  }

  const runtimeManifest = {
    version: 1,
    cardCount: deck.length,
    aspectRatio: Number((136 / 236).toFixed(4)),
    ktx2Available: ktxInfo.available,
    backDom: backs.dom.file,
    backSvg: backs.svg.file,
    tiers: {
      moderado: {
        maxPageSize: tiersOut.moderado.maxPageSize,
        back: tiersOut.moderado.back,
        pages: tiersOut.moderado.pages.map((p) => ({
          pagina: p.pagina,
          file: p.file,
          ktx2File: getKtx2File(p),
          width: p.width,
          height: p.height,
        })),
        cards: tiersOut.moderado.cards,
      },
      alto: {
        maxPageSize: tiersOut.alto.maxPageSize,
        back: tiersOut.alto.back,
        pages: tiersOut.alto.pages.map((p) => ({
          pagina: p.pagina,
          file: p.file,
          ktx2File: getKtx2File(p),
          width: p.width,
          height: p.height,
        })),
        cards: tiersOut.alto.cards,
      },
    },
    dom: Object.fromEntries(
      Object.entries(dom).map(([id, info]) => [
        id,
        { file: info.file, width: info.width, height: info.height },
      ]),
    ),
  };

  await writeFile(RUNTIME_MANIFEST_PATH, JSON.stringify(runtimeManifest, null, 2) + '\n', 'utf8');

  const cardsData = deck.map((card) => ({
    id: card.id,
    ordem: card.ordem,
    arcano: card.arcano,
    naipe: card.naipe,
    numero: card.numero,
    valor: card.valor,
    nome: card.nome,
    descricaoAcessivel: buildDescricao(card),
    mensagem: card.mensagem,
    mensagemAprovada: false,
    incenso: card.incenso,
  }));
  await writeFile(CARDS_DATA_PATH, JSON.stringify(cardsData, null, 2) + '\n', 'utf8');

  const toolManifest = {
    group: 'tarot',
    edition: rawSources.edition,
    author: rawSources.author,
    license: rawSources.license,
    categoryUrl: rawSources.categoryUrl,
    encoders: {
      sharp: sharp.versions,
      webpOptions: WEBP_OPTS,
      ktx: ktxInfo,
    },
    totals: {
      cards: deck.length,
      domBytes: Object.values(dom).reduce((acc, item) => acc + item.bytes, 0),
      moderadoWebpBytes: tiersOut.moderado.totalWebpBytes,
      altoWebpBytes: tiersOut.alto.totalWebpBytes,
      moderadoKtx2Bytes: tiersOut.moderado.totalKtx2Bytes,
      altoKtx2Bytes: tiersOut.alto.totalKtx2Bytes,
    },
    inputs: rawSources.cards,
    backs,
    tiers: tiersOut,
    dom,
  };

  await writeFile(TOOL_MANIFEST_PATH, JSON.stringify(toolManifest, null, 2) + '\n', 'utf8');
  console.log(
    `tarot: ${deck.length} cartas geradas. moderado=${tiersOut.moderado.totalWebpBytes} B WebP, alto=${tiersOut.alto.totalWebpBytes} B WebP. ktx2=${ktxInfo.available}`,
  );
}
