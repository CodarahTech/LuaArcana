import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { cristais, type Cristal, type FormaCristal } from '../../data/cristais';
import { disposeTree, runScene } from '../../three/runScene';
import type { SceneHandle, SceneOptions } from '../../three/hostTypes';
import type { AnimatedTier } from '../../three/tiers';
import { createCrystalGeometry } from './crystalGeometry.ts';

function createRenderer(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({
    alpha: true,
    antialias: false,
    powerPreference: 'high-performance',
  });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  const render = renderer.render.bind(renderer);
  const dispose = renderer.dispose.bind(renderer);
  renderer.dispose = () => {
    dispose();
    renderer.forceContextLoss();
  };
  renderer.render = (scene, camera) => {
    // PMREM renders to an offscreen target before the viewer canvas is attached.
    if (renderer.getRenderTarget() || isOnScreen(host)) {
      render(scene, camera);
    }
  };
  return renderer;
}

function createEnvironment(renderer: THREE.WebGLRenderer) {
  const room = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  try {
    return pmrem.fromScene(room, 0, 0.1, 100, { size: 32 });
  } finally {
    room.dispose();
    pmrem.dispose();
  }
}

function addLighting(scene: THREE.Scene) {
  const key = new THREE.SpotLight(0x83b8ff, 54, 20, 0.52, 0.6);
  key.position.set(-2, 5, 3);
  const rim = new THREE.PointLight(0x287097, 22, 12);
  rim.position.set(2.5, -1, -2);
  scene.add(key, rim, new THREE.AmbientLight(0x91a9d6, 0.65));
}

function readCrystal(host: HTMLElement) {
  const number = Number(host.dataset.crystal);
  const selected = cristais.find(({ n }) => n === number);
  if (!selected) {
    throw new Error('Cristal indisponível.');
  }
  return selected;
}

function createCrystal() {
  const material = new THREE.MeshPhysicalMaterial({
    transmission: 0.91,
    thickness: 1.4,
    ior: 1.55,
    roughness: 0.08,
    clearcoat: 1,
    clearcoatRoughness: 0.07,
    iridescence: 0.15,
    iridescenceIOR: 1.6,
    attenuationDistance: 1.25,
    flatShading: true,
    envMapIntensity: 1.45,
  });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  const lines = new THREE.LineSegments(
    new THREE.BufferGeometry(),
    new THREE.LineBasicMaterial({ color: 0xeceef2, transparent: true, opacity: 0.22 }),
  );
  const group = new THREE.Group();
  group.add(mesh, lines);
  let lastForm: FormaCristal | undefined;
  let lastNumber: number | undefined;

  function select(crystal: Cristal) {
    if (crystal.n === lastNumber) {
      return false;
    }
    lastNumber = crystal.n;
    if (crystal.forma !== lastForm) {
      mesh.geometry.dispose();
      lines.geometry.dispose();
      mesh.geometry = createCrystalGeometry(crystal.forma);
      lines.geometry = new THREE.EdgesGeometry(mesh.geometry, 20);
      lastForm = crystal.forma;
    }
    const dark = crystal.simbolo === 'Ob' || crystal.simbolo === 'Tn';
    const iridescent = crystal.simbolo === 'Lb' || crystal.simbolo === 'Pl';
    material.color.set(crystal.cor);
    material.attenuationColor.set(crystal.cor);
    material.transmission = 0.91 - Number(dark) * 0.88;
    material.roughness = 0.08 + Number(dark) * 0.06;
    material.metalness = Number(dark) * 0.2;
    material.iridescence = 0.15 + Number(iridescent) * 0.85;
    lines.material.opacity = 0.22 + Number(dark) * 0.15;
    return true;
  }

  return { group, select };
}

function rotateCrystal(
  scene: THREE.Scene,
  host: HTMLElement,
  crystal: ReturnType<typeof createCrystal>,
) {
  const { group } = crystal;
  let previous = performance.now();
  let elapsed = 0;
  let speed = 2;
  let previousSelection = host.dataset.crystal;
  scene.onBeforeRender = () => {
    const now = performance.now();
    const delta = Math.min((now - previous) / 1000, 0.035);
    previous = now;
    elapsed += delta;
    if (previousSelection !== host.dataset.crystal) {
      previousSelection = host.dataset.crystal;
      crystal.select(readCrystal(host));
      speed = 3;
      group.scale.setScalar(0.66);
    }

    speed += (0.42 - speed) * delta * 2.2;
    group.rotation.y += speed * delta;
    group.rotation.x = Math.sin(elapsed * 0.5) * 0.18;
    group.rotation.z = 0.16 + Math.sin(elapsed * 0.3) * 0.06;
    group.position.y = Math.sin(elapsed * 0.9) * 0.08;
    group.scale.setScalar(group.scale.x + (1 - group.scale.x) * delta * 5);
  };
}

function setup(renderer: THREE.WebGLRenderer, host: HTMLElement) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0.15, 6.2);
  const environment = createEnvironment(renderer);
  scene.environment = environment.texture;
  addLighting(scene);

  return {
    scene,
    camera,
    async load(tier: AnimatedTier) {
      renderer.transmissionResolutionScale = 0.38 + Number(tier === 'alto') * 0.2;
      const crystal = createCrystal();
      crystal.select(readCrystal(host));
      try {
        await renderer.compileAsync(crystal.group, camera, scene);
      } catch (error) {
        disposeTree(crystal.group);
        throw error;
      }
      crystal.select(readCrystal(host));
      rotateCrystal(scene, host, crystal);
      return crystal.group;
    },
    close: () => environment.dispose(),
  };
}

function isOnScreen(host: HTMLElement) {
  const area = host.getBoundingClientRect();
  return area.bottom > 0 && area.top < innerHeight && area.right > 0 && area.left < innerWidth;
}

export function createCrystalScene(options: SceneOptions): SceneHandle {
  let runtime: SceneHandle | undefined;
  let timer = 0;
  let observed = false;
  const { host } = options;

  function resume() {
    if (options.signal.aborted || document.hidden || !isOnScreen(host)) {
      return;
    }

    try {
      runtime ??= runScene(options, {
        createRenderer: () => createRenderer(host),
        setup: (renderer: THREE.WebGLRenderer) => setup(renderer, host),
      });
      runtime?.setVisible(true);
    } catch {
      options.onFallback();
    }
  }

  function pauseWhileScrolling() {
    runtime?.setVisible(false);
    window.clearTimeout(timer);
    timer = window.setTimeout(resume, 150);
  }

  function stopObserving() {
    window.clearTimeout(timer);
    window.removeEventListener('scroll', pauseWhileScrolling);
    observed = false;
    runtime?.setVisible(false);
  }

  return {
    setVisible(visible) {
      if (!visible) {
        stopObserving();
      } else if (!observed) {
        observed = true;
        window.addEventListener('scroll', pauseWhileScrolling, { passive: true });
        pauseWhileScrolling();
      }
    },
    dispose() {
      stopObserving();
      runtime?.dispose();
    },
  };
}
