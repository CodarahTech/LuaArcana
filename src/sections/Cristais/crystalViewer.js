import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/** Cristal 3D facetado (low-poly, material de vidro com refração). */

function hashJitter(geo, amt, seed = 1) {
  const pos = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const h = Math.sin(v.x * 12.9898 * seed + v.y * 78.233 + v.z * 37.719) * 43758.5453;
    const f = 1 + (h - Math.floor(h) - 0.5) * amt;
    pos.setXYZ(i, v.x * f, v.y * (1 + (f - 1) * 0.5), v.z * f);
  }
  geo.computeVertexNormals();
  return geo;
}

function lathe(points, seg = 6) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), seg);
}

const BUILDERS = {
  ponta: () => hashJitter(lathe([[0, -1.25], [0.5, -1.25], [0.55, 0.45], [0, 1.35]]).toNonIndexed(), 0.12, 2),
  bastao: () => hashJitter(lathe([[0, -1.6], [0.32, -1.6], [0.34, 1.25], [0, 1.6]]).toNonIndexed(), 0.08, 3),
  octaedro: () => {
    const g = new THREE.OctahedronGeometry(1.05, 0);
    g.scale(1, 1.25, 1);
    return g;
  },
  bruto: () => hashJitter(new THREE.IcosahedronGeometry(1.05, 1), 0.45, 5),
  rolado: () => {
    const g = hashJitter(new THREE.IcosahedronGeometry(1, 2), 0.22, 7);
    g.scale(1.1, 0.78, 0.9);
    return g;
  },
};

export function createCrystalViewer(canvas, { mobile }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1 : 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.2, 6.2);

  const key = new THREE.SpotLight(0x5aa6ff, 60, 20, 0.5, 0.6);
  key.position.set(-2, 5, 3);
  scene.add(key);
  const rim = new THREE.PointLight(0x287097, 30, 12);
  rim.position.set(2.5, -1, -2);
  scene.add(rim);
  scene.add(new THREE.AmbientLight(0x223355, 0.6));

  const group = new THREE.Group();
  scene.add(group);
  let mesh = null;
  let edges = null;
  const geoCache = {};

  const state = { running: false, spin: 0, targetScale: 1 };

  function set(cristal) {
    const geo = (geoCache[cristal.forma] ||= BUILDERS[cristal.forma]());
    const opaque = ['Ob', 'Tn'].includes(cristal.simbolo);
    const mat = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(cristal.cor),
      metalness: opaque ? 0.2 : 0,
      roughness: opaque ? 0.12 : 0.06,
      transmission: opaque ? 0 : 0.92,
      thickness: 1.4,
      ior: 1.55,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
      iridescence: cristal.simbolo === 'Lb' || cristal.simbolo === 'Pl' ? 1 : 0.15,
      iridescenceIOR: 1.6,
      attenuationColor: new THREE.Color(cristal.cor),
      attenuationDistance: 1.2,
      flatShading: true,
      envMapIntensity: 1.4,
      transparent: false,
    });
    if (mesh) {
      group.remove(mesh);
      mesh.material.dispose();
    }
    if (edges) {
      group.remove(edges);
      edges.geometry.dispose();
      edges.material.dispose();
    }
    mesh = new THREE.Mesh(geo, mat);
    edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo, 20),
      new THREE.LineBasicMaterial({ color: 0xeceef2, transparent: true, opacity: opaque ? 0.35 : 0.18 })
    );
    group.add(mesh, edges);
    group.scale.setScalar(0.6);
    state.targetScale = 1;
    state.spin = 6; // giro rápido de entrada que desacelera
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  resize();
  addEventListener('resize', resize);

  const clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; this.elapsedTime += d; return d; } };
  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!state.running || !mesh) return;
    const t = clock.elapsedTime;
    state.spin += (0.4 - state.spin) * Math.min(1, dt * 2.2);
    group.rotation.y += state.spin * dt;
    group.rotation.x = Math.sin(t * 0.5) * 0.18;
    group.rotation.z = 0.18 + Math.sin(t * 0.3) * 0.06;
    group.position.y = Math.sin(t * 0.9) * 0.08;
    const s = group.scale.x + (state.targetScale - group.scale.x) * Math.min(1, dt * 5);
    group.scale.setScalar(s);
    renderer.render(scene, camera);
  }

  return { set, frame, resize, state };
}
