import * as THREE from 'three';
import type { FormaCristal } from '../../data/cristais';

function jitter(geometry: THREE.BufferGeometry, amount: number, seed: number) {
  const position = geometry.attributes.position;
  if (!position) {
    return geometry;
  }

  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i);
    const y = position.getY(i);
    const z = position.getZ(i);
    const hash = Math.sin(x * 12.9898 * seed + y * 78.233 + z * 37.719) * 43758.5453;
    const offset = (hash - Math.floor(hash) - 0.5) * amount;
    position.setXYZ(i, x * (1 + offset), y * (1 + offset * 0.5), z * (1 + offset));
  }
  geometry.computeVertexNormals();
  return geometry;
}

function facetedLathe(profile: readonly (readonly [number, number])[]) {
  const indexed = new THREE.LatheGeometry(
    profile.map(([x, y]) => new THREE.Vector2(x, y)),
    6,
  );
  const faceted = indexed.toNonIndexed();
  indexed.dispose();
  return faceted;
}

const builders = {
  ponta: () =>
    jitter(
      facetedLathe([
        [0, -1.25],
        [0.5, -1.25],
        [0.55, 0.45],
        [0, 1.35],
      ]),
      0.12,
      2,
    ),
  bastao: () =>
    jitter(
      facetedLathe([
        [0, -1.6],
        [0.32, -1.6],
        [0.34, 1.25],
        [0, 1.6],
      ]),
      0.08,
      3,
    ),
  octaedro: () => new THREE.OctahedronGeometry(1.05, 0).scale(1, 1.25, 1),
  bruto: () => jitter(new THREE.IcosahedronGeometry(1.05, 1), 0.45, 5),
  rolado: () => jitter(new THREE.IcosahedronGeometry(1, 2), 0.22, 7).scale(1.1, 0.78, 0.9),
};

export function createCrystalGeometry(shape: FormaCristal) {
  return builders[shape]();
}
