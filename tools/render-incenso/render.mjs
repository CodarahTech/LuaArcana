// Gera as 4 imagens WebP transparentes do incenso por produto: node tools/render-incenso/render.mjs
import { Buffer } from 'node:buffer';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { createServer } from 'vite';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const outDir = path.join(root, 'public/rituais');
const slugs = ['salvia-e-roma', 'laranja-e-cravo', 'rosas-e-sandalo', 'turmalina-negra'];

const server = await createServer({
  root,
  server: { host: '127.0.0.1', port: 0, strictPort: true },
  logLevel: 'silent',
});
await server.listen();
const { port } = server.httpServer.address();

const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
});

try {
  const page = await browser.newPage({
    viewport: { width: 900, height: 900 },
    deviceScaleFactor: 2,
  });

  await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
  const baseUrl = `http://127.0.0.1:${port}`;

  await mkdir(outDir, { recursive: true });
  for (const slug of slugs) {
    const dataUrl = await page.evaluate(
      async ({ baseUrl: origin, slug: productSlug }) => {
        const THREE = await import(`${origin}/node_modules/three/build/three.module.js`);
        const { makeHolder, makeVareta } = await import(`${origin}/tools/render-incenso/ritualIncenseModel.js`);
        const scene = new THREE.Scene();
        const camera = new THREE.PerspectiveCamera(32, 1, 0.05, 12);
        camera.position.set(0, 1.33, 2.58);
        camera.lookAt(0.135, 0.77, 0);

        const key = new THREE.DirectionalLight(0xffe5cd, 2.45);
        key.position.set(-2, 4, 3);
        const rim = new THREE.DirectionalLight(0xd8e7ff, 2.1);
        rim.position.set(2.1, 1.5, -0.45);
        scene.add(key, rim, new THREE.AmbientLight(0xddeaff, 0.63));

        const holder = makeHolder(24);
        const vareta = makeVareta(24);
        vareta.select(productSlug);
        vareta.pivot.rotation.z = -0.23;
        vareta.setFade(1, 0);
        scene.add(holder, vareta.pivot);

        const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
        renderer.setPixelRatio(1);
        renderer.setSize(900, 900, false);
        renderer.render(scene, camera);
        const url = renderer.domElement.toDataURL('image/png');
        renderer.dispose();
        return url;
      },
      { baseUrl, slug },
    );

    const png = Buffer.from(dataUrl.split(',')[1], 'base64');
    const outPath = path.join(outDir, `incenso-canto-${slug}.webp`);
    const webp = await sharp(png)
      .trim()
      .resize({ height: 776, fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 92, alphaQuality: 100 })
      .toBuffer();
    await writeFile(outPath, webp);
    const meta = await sharp(webp).metadata();
    console.log(`${slug}: ${meta.width}x${meta.height}, ${webp.length} bytes -> ${outPath}`);
  }
} finally {
  await browser.close();
  await server.close();
}
