import { Buffer } from 'node:buffer';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { URL } from 'node:url';
import { Document, NodeIO } from '@gltf-transform/core';
import {
  EXTMeshoptCompression,
  KHRTextureBasisu,
  KHRMeshQuantization,
} from '@gltf-transform/extensions';
import { meshopt } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer';
import { CylinderGeometry } from 'three';
import { encodeToKTX2 } from 'ktx2-encoder';

const output = new URL('../../../src/three/fixtures/media/', import.meta.url);
const profiles = [
  { name: 'moderado', size: 256, sides: 12, rings: 8 },
  { name: 'alto', size: 512, sides: 32, rings: 24 },
];
const parts = [
  {
    name: 'Massa caramelo',
    color: [163, 108, 65],
    radii: [0.009, 0.011],
    length: 0.79,
    center: 0.105,
  },
  {
    name: 'Bambu bege-amarelado',
    color: [216, 185, 131],
    radii: [0.0045, 0.004],
    length: 0.22,
    center: -0.4,
  },
];
const sha256 = (bytes) => createHash('sha256').update(bytes).digest('hex');

function texture(part, size) {
  const rgb = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const grain = Math.sin(x * 1.95 + Math.sin(y * 0.04)) * 6;
      const roughness = ((Math.imul(x + 127, y + 473) ^ Math.imul(x * y, 1597)) & 15) - 7;
      const offset = (y * size + x) * 4;
      for (let channel = 0; channel < 3; channel += 1) {
        rgb[offset + channel] = Math.round(part.color[channel] + grain + roughness);
      }
      rgb[offset + 3] = 255;
    }
  }
  return encodeToKTX2(rgb, {
    isUASTC: true,
    enableDebug: false,
    generateMipmap: true,
    isPerceptual: true,
    imageDecoder: async () => ({ data: rgb, width: size, height: size }),
  });
}

function addPart(document, buffer, scene, part, image, profile) {
  const [top, bottom] = part.radii;
  const geometry = new CylinderGeometry(top, bottom, part.length, profile.sides, profile.rings);
  const primitive = document.createPrimitive();
  for (const [source, target, type] of [
    ['position', 'POSITION', 'VEC3'],
    ['normal', 'NORMAL', 'VEC3'],
    ['uv', 'TEXCOORD_0', 'VEC2'],
  ]) {
    const accessor = document.createAccessor().setType(type).setBuffer(buffer);
    accessor.setArray(geometry.getAttribute(source).array);
    primitive.setAttribute(target, accessor);
  }
  primitive.setIndices(
    document.createAccessor().setType('SCALAR').setBuffer(buffer).setArray(geometry.index.array),
  );
  const surface = document.createTexture(part.name).setMimeType('image/ktx2').setImage(image);
  primitive.setMaterial(
    document.createMaterial(part.name).setRoughnessFactor(0.92).setBaseColorTexture(surface),
  );
  const mesh = document.createMesh(part.name).addPrimitive(primitive);
  scene.addChild(document.createNode(part.name).setMesh(mesh).setTranslation([0, part.center, 0]));
  geometry.dispose();
}

async function encodeProfile(profile, io) {
  const document = new Document();
  const buffer = document.createBuffer();
  const scene = document.createScene('Baunilha Black');
  for (const part of parts) {
    addPart(document, buffer, scene, part, await texture(part, profile.size), profile);
  }
  document.createExtension(KHRTextureBasisu).setRequired(true);
  await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
  const glb = await io.writeBinary(document);
  const parsed = await io.readBinary(glb);
  const extensions = parsed
    .getRoot()
    .listExtensionsUsed()
    .map((extension) => extension.extensionName);
  if (
    !extensions.includes('EXT_meshopt_compression') ||
    !extensions.includes('KHR_texture_basisu')
  ) {
    throw new Error('GLB sem as extensões esperadas.');
  }
  const textures = parsed.getRoot().listTextures();
  const files = { ['baunilha-black-' + profile.name + '.glb']: glb };
  for (const [index, surface] of textures.entries()) {
    const bytes = Buffer.from(surface.getImage());
    const magic = Buffer.from('ab4b5458203230bb0d0a1a0a', 'hex');
    if (!bytes.subarray(0, 12).equals(magic) || bytes.readUInt32LE(40) < 2) {
      throw new Error('Textura sem cabeçalho KTX2 ou mipmaps.');
    }
    files[profile.name + '-material-' + index + '.ktx2'] = bytes;
  }
  return files;
}

export async function generate() {
  await mkdir(output, { recursive: true });
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const io = new NodeIO()
    .registerExtensions([EXTMeshoptCompression, KHRTextureBasisu, KHRMeshQuantization])
    .registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder });
  const manifest = {
    source: 'CAT-T2.md:8-11 · Baunilha Black',
    encoder: 'ktx2-encoder@0.6.0',
    recipeSha256: sha256(await readFile(new URL(import.meta.url))),
    profiles,
    files: {},
  };
  for (const profile of profiles) {
    const files = await encodeProfile(profile, io);
    for (const [name, bytes] of Object.entries(files)) {
      const digest = sha256(bytes);
      await writeFile(new URL(name, output), bytes);
      manifest.files[name] = digest;
      console.log(digest, name, bytes.byteLength + ' bytes');
    }
  }
  await writeFile(new URL('manifest.json', output), JSON.stringify(manifest, null, 2) + '\n');
}
