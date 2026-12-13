import {
  AmbientLight,
  DirectionalLight,
  Group,
  MathUtils,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';
import { disposeTree, runScene } from '../../src/three/runScene';
import { makeHolder, makeVareta } from './ritualIncenseModel';
import { makeSmoke } from './ritualSmoke';

function isOnScreen(host) {
  const rect = host.getBoundingClientRect();
  return (
    rect.bottom > 0 &&
    rect.top < globalThis.innerHeight &&
    rect.left < globalThis.innerWidth &&
    rect.right > 0
  );
}

function createRenderer(host) {
  const renderer = new WebGLRenderer({ alpha: true, antialias: false });
  const dispose = renderer.dispose.bind(renderer);
  renderer.dispose = () => {
    dispose();
    renderer.forceContextLoss();
  };
  const render = renderer.render.bind(renderer);
  renderer.render = (scene, camera) => {
    if (isOnScreen(host)) {
      render(scene, camera);
    }
  };
  return renderer;
}

function addLights(scene) {
  const key = new DirectionalLight(0xffe5cd, 2.45);
  key.position.set(-2, 4, 3);
  const rim = new DirectionalLight(0xd8e7ff, 2.1);
  rim.position.set(2.1, 1.5, -0.45);
  scene.add(key, rim, new AmbientLight(0xddeaff, 0.63));
}

function makeContactShadow() {
  const geometry = new PlaneGeometry(0.53, 0.53);
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      void main() {
        float radius = length((vUv - .5) * 2.);
        gl_FragColor = vec4(0., 0., 0., .52 * (1. - smoothstep(.35, .95, radius)));
      }
    `,
  });
  const shadow = new Mesh(geometry, material);
  shadow.rotation.x = -Math.PI / 2;
  return shadow;
}

function makeMotion(host, canvas, vareta, smoke, camera) {
  const { pivot, ember } = vareta;
  let current = host.dataset.product;
  let intensity = 1;
  let previous;
  let elapsed = 0;
  let targetX = 0;
  let targetY = 0;
  vareta.select(current);

  function pointer(event) {
    if (event.pointerType !== 'mouse') {
      return;
    }
    const rect = host.getBoundingClientRect();
    targetX = MathUtils.clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5);
    targetY = MathUtils.clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5);
  }

  function center() {
    targetX = 0;
    targetY = 0;
  }

  function step() {
    const now = globalThis.performance.now() / 1000;
    const delta = Math.min(now - (previous ?? now), 0.035);
    previous = now;
    elapsed += delta;
    const next = host.dataset.product;
    if (current !== next) {
      intensity = Math.max(0, intensity - delta * 10);
      if (intensity === 0) {
        current = next;
        vareta.select(current);
      }
    } else {
      intensity = Math.min(1, intensity + delta * 7);
    }
    if (canvas.dataset.productMesh !== current) {
      canvas.dataset.productMesh = current;
    }

    pivot.rotation.y += delta * 0.31;
    pivot.rotation.x = MathUtils.damp(pivot.rotation.x, targetY * 0.115, 5, delta);
    pivot.rotation.z = MathUtils.damp(
      pivot.rotation.z,
      -0.23 + Math.sin(elapsed * 0.62) * 0.024 - targetX * 0.16,
      5,
      delta,
    );
    vareta.setFade(intensity, elapsed);
    ember.getWorldPosition(smoke.position);
    smoke.quaternion.copy(camera.quaternion);
    smoke.material.uniforms.uTime.value = elapsed;
    smoke.material.uniforms.uOpacity.value = intensity;
  }

  return { step, pointer, center };
}

function setup(renderer, host) {
  const scene = new Scene();
  const camera = new PerspectiveCamera(32, 1, 0.05, 12);
  camera.position.set(0, 1.33, 2.58);
  camera.lookAt(0.135, 0.77, 0);
  addLights(scene);
  let motion;
  const pointer = (event) => motion?.pointer(event);
  const center = () => motion?.center();
  host.addEventListener('pointermove', pointer, { passive: true });
  host.addEventListener('pointerleave', center);

  return {
    scene,
    camera,
    async load(tier) {
      const full = tier === 'alto';
      const geometryDetail = 12 + Number(full) * 12;
      const vase = makeHolder(geometryDetail);
      const stick = makeVareta(geometryDetail);
      const smoke = makeSmoke(full);
      const group = new Group();
      group.add(makeContactShadow(), vase, stick.pivot, smoke);
      const nextMotion = makeMotion(host, renderer.domElement, stick, smoke, camera);
      try {
        await renderer.compileAsync(group, camera, scene);
      } catch (error) {
        disposeTree(group);
        throw error;
      }
      motion = nextMotion;
      scene.onBeforeRender = motion.step;
      renderer.domElement.dataset.incenseTier = tier;
      return group;
    },
    close() {
      host.removeEventListener('pointermove', pointer);
      host.removeEventListener('pointerleave', center);
    },
  };
}

export function createRitualScene(options) {
  let runtime;
  let delay;
  let watching = false;
  const { host } = options;

  function stopWatching() {
    globalThis.clearTimeout(delay);
    globalThis.removeEventListener('scroll', schedule);
    watching = false;
  }

  function start() {
    stopWatching();
    if (options.signal.aborted || globalThis.document.hidden || !isOnScreen(host)) {
      return;
    }
    try {
      runtime = runScene(options, {
        createRenderer: () => createRenderer(host),
        setup: (renderer) => setup(renderer, host),
      });
      runtime.setVisible(true);
    } catch {
      options.onFallback();
    }
  }

  function schedule() {
    globalThis.clearTimeout(delay);
    delay = globalThis.setTimeout(start, 120);
  }

  return {
    setVisible(visible) {
      if (runtime) {
        runtime.setVisible(visible);
      } else if (!visible) {
        stopWatching();
      } else if (!watching) {
        watching = true;
        globalThis.addEventListener('scroll', schedule, { passive: true });
        schedule();
      }
    },
    dispose() {
      stopWatching();
      runtime?.dispose();
    },
  };
}
