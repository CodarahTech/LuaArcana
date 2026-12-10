/* global fetch, window */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout } from 'node:timers';
import { fileURLToPath, URL } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = path.join(root, 'public/cristais');
const SPRITE_SIZE = 280;

const TRANSPARENT_BG_CSS = `
  html,
  body,
  #root,
  main,
  #cristais,
  #cristais * {
    background: transparent !important;
    background-image: none !important;
  }

  body > *:not(#root),
  #root > *:not(main),
  main > *:not(#cristais),
  #cristais header,
  #cristais [role="group"],
  #cristais-detalhes,
  #cristais [class*="facets"],
  #cristais [class*="sprite"],
  #cristais [class*="atmosphere"],
  #cristais [class*="pairings"],
  .pointer-ring,
  .cursor,
  .cursor-trail {
    opacity: 0 !important;
    visibility: hidden !important;
  }
`;

function parseUrlArg(argv) {
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--url' && i + 1 < argv.length) {
      return argv[i + 1];
    }
    if (arg.startsWith('--url=')) {
      return arg.slice('--url='.length);
    }
  }
  if (process.env.CRYSTAL_SPRITES_URL) {
    return process.env.CRYSTAL_SPRITES_URL;
  }
  return '';
}

async function isServerUp(url) {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForHttpReady(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isServerUp(url)) {
      return;
    }
    await new Promise((resolve) => {
      setTimeout(resolve, 250);
    });
  }
  throw new Error(`Timed out waiting for dev server at ${url}`);
}

function startLocalViteServer(port) {
  const viteBin = path.join(root, 'node_modules/vite/bin/vite.js');
  const logs = [];
  const child = spawn(
    process.execPath,
    [viteBin, '--mode', 'development', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
    { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] },
  );
  child.stdout.on('data', (chunk) => {
    logs.push(chunk.toString());
  });
  child.stderr.on('data', (chunk) => {
    logs.push(chunk.toString());
  });
  child.getLogs = () => logs.join('');
  return child;
}

async function captureCrystalSprites(baseUrl) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--enable-webgl', '--ignore-gpu-blocklist'],
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 1280, height: 900 },
      deviceScaleFactor: 2,
    });
    await context.addInitScript(() => {
      let virtualNow = 1000;
      let frozen = true;
      const nativeRaf = window.requestAnimationFrame.bind(window);
      window.performance.now = () => virtualNow;
      window.requestAnimationFrame = (cb) =>
        nativeRaf(() => {
          if (!frozen) {
            virtualNow += 16;
          }
          cb(virtualNow);
        });
      window.__advanceCrystalFrames = (count) =>
        new Promise((resolve) => {
          let left = count;
          const tick = () => {
            if (left <= 0) {
              frozen = true;
              nativeRaf(() => {
                nativeRaf(resolve);
              });
              return;
            }
            left -= 1;
            nativeRaf(tick);
          };
          frozen = false;
          nativeRaf(tick);
        });
    });
    const targetUrl = new URL(baseUrl);
    targetUrl.searchParams.set('direto', '');
    targetUrl.searchParams.set('tier', 'alto');

    const page = await context.newPage();
    await page.goto(targetUrl.toString(), { waitUntil: 'domcontentloaded' });

    const viewer = page.locator('#cristais [data-crystal-viewer]');
    await viewer.scrollIntoViewIfNeeded();
    await page.waitForSelector('#cristais [data-crystal-viewer] canvas', {
      state: 'visible',
      timeout: 30000,
    });
    await page.addStyleTag({ content: TRANSPARENT_BG_CSS });

    await mkdir(outDir, { recursive: true });
    const buttons = page.locator('#cristais [role="group"] button');
    const count = await buttons.count();
    const results = [];

    for (let i = 0; i < count; i += 1) {
      const btn = buttons.nth(i);
      await btn.evaluate((el) => {
        el.click();
      });
      await page.evaluate(() => window.__advanceCrystalFrames(48));

      const pngBuffer = await viewer.screenshot({
        type: 'png',
        omitBackground: true,
      });

      const fileName = `cristal-${String(i + 1).padStart(2, '0')}.webp`;
      const webpBuffer = await sharp(pngBuffer)
        .resize(SPRITE_SIZE, SPRITE_SIZE, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
        .webp({ quality: 75, alphaQuality: 75, effort: 6 })
        .toBuffer();

      await writeFile(path.join(outDir, fileName), webpBuffer);
      results.push({ name: fileName, bytes: webpBuffer.length });
    }

    return results;
  } finally {
    await browser.close();
  }
}

async function main() {
  const explicitUrl = parseUrlArg(process.argv.slice(2));
  let baseUrl = explicitUrl;
  let server = null;

  if (!baseUrl) {
    const defaultDevUrl = 'http://127.0.0.1:5173/';
    if (await isServerUp(defaultDevUrl)) {
      baseUrl = defaultDevUrl;
    } else {
      const port = 4173;
      baseUrl = `http://127.0.0.1:${port}/`;
      server = startLocalViteServer(port);
    }
  }

  try {
    await waitForHttpReady(baseUrl, 30000);
    const outputs = await captureCrystalSprites(baseUrl);
    let totalBytes = 0;
    for (const item of outputs) {
      totalBytes += item.bytes;
      console.log(`public/cristais/${item.name}: ${SPRITE_SIZE}x${SPRITE_SIZE} (${item.bytes} bytes)`);
    }
    console.log(`Total: ${outputs.length} sprites, ${totalBytes} bytes`);
  } catch (error) {
    if (server) {
      console.error('Vite server logs:\n' + server.getLogs());
    }
    throw error;
  } finally {
    if (server) {
      server.kill('SIGTERM');
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
