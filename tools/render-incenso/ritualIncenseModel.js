import {
  CylinderGeometry,
  DataTexture,
  Group,
  LatheGeometry,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  Vector2,
} from 'three';
import { makeRandom } from '../../src/three/effects/noise';

// Photo-matched proportions in scene units. The photos do not supply physical measurements.
const reference = {
  'salvia-e-roma': { paste: '#a39957', bamboo: '#788345', radius: 0.0165, exposed: 0.174 },
  'laranja-e-cravo': { paste: '#9e643e', bamboo: '#af8259', radius: 0.017, exposed: 0.165 },
  'rosas-e-sandalo': { paste: '#d65380', bamboo: '#ba5475', radius: 0.016, exposed: 0.146 },
  'turmalina-negra': { paste: '#39414d', bamboo: '#493b31', radius: 0.021, exposed: 0.21 },
};

const length = 1.23;
const socket = 0.069;

function makeGrain(fibres = false, seed = 5042) {
  const width = 128;
  const height = 256;
  const pixels = new Uint8Array(width * height * 4);
  const random = makeRandom(seed);
  const strands = Array.from({ length: width }, () => random());
  for (let index = 0; index < pixels.length; index += 4) {
    const col = (index / 4) % width;
    const row = Math.floor(index / (width * 4));
    let shade = 190 + random() * 48;
    if (fibres) {
      shade = 190 + strands[col] * 48 + random() * 13;
    } else if (random() < 0.09) {
      shade -= 65 + random() * 30;
    } else {
      shade += Math.sin(row * 0.13 + col * 0.31) * 7;
    }
    shade = Math.round(Math.max(0, Math.min(255, shade)));
    pixels.set([shade, shade, shade, 255], index);
  }
  const grain = new DataTexture(pixels, width, height);
  grain.needsUpdate = true;
  return grain;
}

export function makeHolder(radialSegments) {
  // Shallow clay dish and recessed socket, adapted from the previous incense scene.
  const profile = [
    [0, 0.012],
    [0.09, 0.012],
    [0.16, 0.032],
    [0.177, 0.061],
    [0.173, 0.069],
    [0.158, 0.056],
    [0.125, 0.035],
    [0.038, 0.038],
    [0.021, socket],
    [0.008, socket],
    [0.008, 0.04],
    [0, 0.04],
  ];
  return new Mesh(
    new LatheGeometry(
      profile.map(([radius, y]) => new Vector2(radius, y)),
      radialSegments,
    ),
    new MeshStandardMaterial({ color: 0x3e4551, roughness: 0.85, roughnessMap: makeGrain(false, 763) }),
  );
}

export function makeVareta(radialSegments) {
  const pivot = new Group();
  pivot.position.y = socket;
  const bamboo = new Mesh(
    new CylinderGeometry(0.82, 1, 1, radialSegments),
    new MeshStandardMaterial({ map: makeGrain(true, 194), roughness: 0.87, transparent: true }),
  );
  const coating = [
    [0, 0],
    [0.78, 0],
    [0.96, 0.016],
    [1, 0.21],
    [0.96, 0.57],
    [1.03, 0.81],
    [0.98, 0.985],
    [0.7, 1],
    [0, 1],
  ];
  const grain = makeGrain();
  const paste = new Mesh(
    new LatheGeometry(
      coating.map(([radius, y]) => new Vector2(radius, y)),
      radialSegments,
    ),
    new MeshStandardMaterial({ map: grain, bumpMap: grain, bumpScale: 0.004, roughness: 0.96, transparent: true }),
  );
  const ash = new Mesh(
    new SphereGeometry(1, radialSegments, 5),
    new MeshStandardMaterial({ color: 0x514844, roughness: 1, transparent: true }),
  );
  const ember = new Mesh(
    new SphereGeometry(1, radialSegments, 5),
    new MeshStandardMaterial({
      color: 0x551e11,
      emissive: 0xff6427,
      emissiveIntensity: 2.1,
      transparent: true,
    }),
  );
  pivot.add(bamboo, paste, ash, ember);
  return {
    pivot,
    ember,
    select(slug) {
      const form = reference[slug] ?? reference['salvia-e-roma'];
      const { radius, exposed } = form;
      const pasteHeight = length - exposed;
      const core = radius * 0.52;
      bamboo.scale.set(core, exposed + 0.008, core);
      bamboo.position.y = exposed / 2;
      bamboo.material.color.set(form.bamboo);
      paste.scale.set(radius, pasteHeight, radius);
      paste.position.y = exposed;
      paste.material.color.set(form.paste);
      ash.scale.set(radius * 0.95, radius * 0.68, radius * 0.95);
      ash.position.y = length - radius * 0.29;
      ember.scale.set(radius * 0.86, radius * 0.37, radius * 0.86);
      ember.position.y = length + radius * 0.13;
    },
    setFade(alpha, time) {
      bamboo.material.opacity = alpha;
      paste.material.opacity = alpha;
      ash.material.opacity = alpha;
      ember.material.opacity = alpha;
      ember.material.emissiveIntensity = 1.9 + Math.sin(time * 3.8) * 0.23;
    },
  };
}
