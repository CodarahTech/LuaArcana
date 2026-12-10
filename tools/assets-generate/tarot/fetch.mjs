/* global fetch */
import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { fileURLToPath, URLSearchParams } from 'node:url';
import { buildDeckSpec } from './deckSpec.mjs';

const THIS_DIR = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(THIS_DIR, '../../..');
const INPUT_DIR = path.join(ROOT_DIR, 'tools/inputs/tarot');
const FRONTS_DIR = path.join(INPUT_DIR, 'fronts');
const SOURCES_PATH = path.join(INPUT_DIR, 'sources.json');
const USER_AGENT = 'LuaArcanaAssetPipeline/1.0 (https://codara.tech)';

function sha(algorithm, buffer) {
  return createHash(algorithm).update(buffer).digest('hex');
}

async function queryCommonsBatch(titles) {
  const qs = new URLSearchParams({
    action: 'query',
    format: 'json',
    titles: titles.join('|'),
    prop: 'imageinfo',
    iiprop: 'url|size|mime|sha1|extmetadata',
  });
  const response = await fetch(`https://commons.wikimedia.org/w/api.php?${qs}`, {
    headers: { 'User-Agent': USER_AGENT },
  });
  if (!response.ok) {
    throw new Error(`Wikimedia API HTTP ${response.status}`);
  }
  const payload = await response.json();
  return Object.values(payload.query?.pages ?? {});
}

async function fetchCommonsMetadata(deck) {
  const byTitle = new Map();
  const titles = deck.map((card) => card.commonsTitle);
  for (let i = 0; i < titles.length; i += 40) {
    const pages = await queryCommonsBatch(titles.slice(i, i + 40));
    for (const page of pages) {
      byTitle.set(page.title, page);
    }
  }
  return byTitle;
}

function extractImageMeta(page, commonsTitle) {
  if (!page || !page.imageinfo || page.imageinfo.length === 0) {
    throw new Error(`Imagem ausente no Wikimedia Commons: ${commonsTitle}`);
  }
  const info = page.imageinfo[0];
  const ext = info.extmetadata ?? {};
  const license = ext.LicenseShortName?.value ?? ext.UsageTerms?.value ?? '';
  if (!license.toLowerCase().includes('public domain')) {
    throw new Error(`Licença inesperada para ${commonsTitle}: ${license}`);
  }
  const cleanUrl = info.url.split('?')[0];
  return {
    commonsTitle,
    descriptionUrl: info.descriptionurl,
    imageUrl: cleanUrl,
    mime: info.mime,
    width: info.width,
    height: info.height,
    bytes: info.size,
    expectedSha1: info.sha1,
    license,
    artist: ext.Artist?.value ?? 'Pamela Colman Smith (1909)',
  };
}

const SLEEP_MS = 500;

async function fetchWithRetry(url) {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
    if (response.ok) {
      return response;
    }
    if (response.status !== 429 && response.status !== 503) {
      throw new Error(`Download falhou (${response.status}) para ${url}`);
    }
    const retryAfter = Number(response.headers.get('retry-after') ?? 0);
    const delayMs = Math.max(retryAfter * 1000, 2000 * (attempt + 1));
    console.log(`Aguardando ${delayMs}ms apos HTTP ${response.status} em ${url}`);
    await sleep(delayMs);
  }
  throw new Error(`Download falhou apos tentativas para ${url}`);
}

async function downloadFront(card, meta) {
  const localRel = `tools/inputs/tarot/fronts/${card.id}.jpg`;
  const localAbs = path.join(ROOT_DIR, localRel);
  if (existsSync(localAbs)) {
    const existing = await readFile(localAbs);
    if (sha('sha1', existing) === meta.expectedSha1) {
      return {
        ...meta,
        id: card.id,
        localFile: localRel,
        sha256: sha('sha256', existing),
      };
    }
  }

  await sleep(SLEEP_MS);
  const response = await fetchWithRetry(meta.imageUrl);
  const buffer = Buffer.from(await response.arrayBuffer());
  const actualSha1 = sha('sha1', buffer);
  if (actualSha1 !== meta.expectedSha1) {
    throw new Error(
      `SHA-1 divergente para ${card.id}: esperado ${meta.expectedSha1}, obtido ${actualSha1}`,
    );
  }
  await writeFile(localAbs, buffer);
  return {
    ...meta,
    id: card.id,
    localFile: localRel,
    sha256: sha('sha256', buffer),
  };
}

export async function fetchTarotInputs() {
  await mkdir(FRONTS_DIR, { recursive: true });
  const deck = buildDeckSpec();
  const byTitle = await fetchCommonsMetadata(deck);
  const sources = [];

  for (let i = 0; i < deck.length; i += 1) {
    const card = deck[i];
    const page = byTitle.get(card.commonsTitle);
    const meta = extractImageMeta(page, card.commonsTitle);
    const record = await downloadFront(card, meta);
    sources.push(record);
    console.log(`[${i + 1}/${deck.length}] ${card.id} OK (${record.width}x${record.height})`);
  }

  const document = {
    edition: 'Rider-Waite-Smith Tarot (1909, Roses & Lilies back edition)',
    author: 'Pamela Colman Smith (art), Arthur Edward Waite (direction)',
    categoryUrl:
      'https://commons.wikimedia.org/wiki/Category:Rider-Waite_tarot_deck_(Roses_%26_Lilies)',
    license: 'Public domain',
    count: sources.length,
    cards: sources,
  };
  await writeFile(SOURCES_PATH, JSON.stringify(document, null, 2) + '\n', 'utf8');
  return document;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await fetchTarotInputs();
}
