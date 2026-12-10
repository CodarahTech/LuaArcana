/* global fetch */
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout } from 'node:timers';
import { fileURLToPath, URL } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = path.join(root, 'src/assets/hero');

const LANDSCAPE_SIZES = [
  { name: 'hero-1600.webp', width: 1600, height: 900 },
  { name: 'hero-1024.webp', width: 1024, height: 576 },
  { name: 'hero-640.webp', width: 640, height: 360 },
];

const PORTRAIT_SIZES = [
  { name: 'hero-portrait-780.webp', width: 780, height: 1688 },
  { name: 'hero-portrait-390.webp', width: 390, height: 844 },
];

const OVERLAY_HIDE_CSS = `
  body > *:not(#root),
  #root > *:not(main),
  main > *:not(#hero),
  #hero > div > *:not([class*="canvas-host"]) {
    opacity: 0 !important;
    visibility: hidden !important;
    pointer-events: none !important;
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
  if (process.env.HERO_POSTER_URL) {
    return process.env.HERO_POSTER_URL;
  }
  return '';
}

async function waitForHttpReady(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      if (response.ok) {
        return;
      }
    } catch {
      // Server still starting.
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

async function captureHeroPng(browser, baseUrl, viewport, deviceScaleFactor) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor,
  });
  try {
    const targetUrl = new URL(baseUrl);
    if (!targetUrl.searchParams.has('tier')) {
      targetUrl.searchParams.set('tier', 'alto');
    }
    const page = await context.newPage();
    await page.goto(targetUrl.toString(), { waitUntil: 'domcontentloaded' });

    const silentBtn = page.getByRole('button', { name: /silêncio/i });
    await silentBtn.waitFor({ state: 'visible', timeout: 15000 });
    await silentBtn.click();

    await page.waitForSelector('#hero canvas', {
      state: 'visible',
      timeout: 30000,
    });
    await page.waitForTimeout(5500);

    await page.addStyleTag({ content: OVERLAY_HIDE_CSS });
    await page.waitForTimeout(150);

    const pngBuffer = await page.screenshot({ type: 'png' });
    return pngBuffer;
  } finally {
    await context.close();
  }
}

async function encodePosters(pngBuffer, specs) {
  await mkdir(outDir, { recursive: true });
  const results = [];
  for (const spec of specs) {
    const outPath = path.join(outDir, spec.name);
    const webpBuffer = await sharp(pngBuffer)
      .resize(spec.width, spec.height, { fit: 'cover', position: 'centre' })
      .webp({ quality: 80, effort: 6 })
      .toBuffer();
    await writeFile(outPath, webpBuffer);
    results.push({
      name: spec.name,
      width: spec.width,
      height: spec.height,
      bytes: webpBuffer.length,
    });
  }
  return results;
}

async function isServerUp(url) {
  try {
    const response = await fetch(url);
    return response.ok;
  } catch {
    return false;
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
    const browser = await chromium.launch({
      headless: true,
      args: ['--enable-webgl', '--ignore-gpu-blocklist'],
    });
    try {
      const landscapePng = await captureHeroPng(browser, baseUrl, { width: 1600, height: 900 }, 1);
      const portraitPng = await captureHeroPng(browser, baseUrl, { width: 390, height: 844 }, 2);
      const outputs = [
        ...(await encodePosters(landscapePng, LANDSCAPE_SIZES)),
        ...(await encodePosters(portraitPng, PORTRAIT_SIZES)),
      ];
      for (const item of outputs) {
        console.log(`src/assets/hero/${item.name}: ${item.width}x${item.height} (${item.bytes} bytes)`);
      }
    } finally {
      await browser.close();
    }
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
