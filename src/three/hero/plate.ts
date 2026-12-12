import * as THREE from 'three';
import { glslNoise } from './noise3d';
import { HERO_COLORS } from './sky';

const DISH_PROFILE: ReadonlyArray<readonly [number, number]> = [
  [0.0, 0.0],
  [0.3, 0.0],
  [0.42, 0.015],
  [0.47, 0.05],
  [0.48, 0.085],
  [0.46, 0.095],
  [0.43, 0.07],
  [0.36, 0.05],
  [0.12, 0.045],
  [0.05, 0.06],
  [0.045, 0.11],
  [0.0, 0.115],
];

const STICK_TOP = 1.72;

function createGlowTexture(): THREE.CanvasTexture | null {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return null;
  }
  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255,220,170,1)');
  grad.addColorStop(0.12, 'rgba(232,162,92,0.75)');
  grad.addColorStop(0.4, 'rgba(232,140,70,0.18)');
  grad.addColorStop(1, 'rgba(232,140,70,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function addDishToIncense(incense: THREE.Group) {
  const ashPieces = new THREE.Group();
  const points = DISH_PROFILE.map(([x, y]) => new THREE.Vector2(x, y));
  const ceramic = new THREE.MeshStandardMaterial({
    color: 0x1b2032,
    roughness: 0.42,
    metalness: 0.15,
  });
  incense.add(new THREE.Mesh(new THREE.LatheGeometry(points, 64), ceramic));

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.47, 0.006, 8, 96),
    new THREE.MeshStandardMaterial({ color: 0xbac6d6, roughness: 0.25, metalness: 0.9 }),
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.088;
  incense.add(rim);

  const ashMat = new THREE.MeshStandardMaterial({ color: 0x6b6763, roughness: 1 });
  for (let i = 0; i < 7; i += 1) {
    const piece = new THREE.Mesh(
      new THREE.CylinderGeometry(0.012, 0.014, 0.05 + Math.random() * 0.05, 6),
      ashMat,
    );
    const angle = 0.4 + Math.random() * 0.9;
    const radius = 0.16 + Math.random() * 0.18;
    piece.position.set(Math.cos(angle) * radius, 0.058, Math.sin(angle) * radius);
    piece.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI);
    ashPieces.add(piece);
  }
  incense.add(ashPieces);
  return ashPieces;
}

export interface HeroIncenseAssembly {
  readonly root: THREE.Group;
  readonly ember: THREE.Mesh;
  readonly emberMat: THREE.ShaderMaterial;
  readonly glow: THREE.Sprite;
  readonly emberLight: THREE.PointLight;
  readonly ashPieces: THREE.Group;
}

export function createHeroIncense(uTime: THREE.IUniform<number>): HeroIncenseAssembly {
  const root = new THREE.Group();
  root.position.set(0, -0.98, 0);
  const ashPieces = addDishToIncense(root);

  const stick = new THREE.Group();
  stick.position.set(0, 0.1, 0);
  stick.rotation.z = -0.13;
  stick.rotation.x = 0.06;
  root.add(stick);

  const bamboo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0105, 0.0115, 0.5, 10),
    new THREE.MeshStandardMaterial({ color: 0xa47e55, roughness: 0.7 }),
  );
  bamboo.position.y = 0.25 - 0.06;
  stick.add(bamboo);

  const coat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.021, STICK_TOP - 0.36, 12, 1),
    new THREE.MeshStandardMaterial({ color: 0x2c1c17, roughness: 0.95 }),
  );
  coat.position.y = 0.36 + (STICK_TOP - 0.36) / 2;
  stick.add(coat);

  const ash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.0185, 0.07, 12),
    new THREE.MeshStandardMaterial({ color: 0x77726d, roughness: 1 }),
  );
  ash.position.y = STICK_TOP + 0.035;
  stick.add(ash);

  const emberMat = new THREE.ShaderMaterial({
    uniforms: { uTime, uHeat: { value: 0 } },
    vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vP; void main(){ vN = normal; vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);} `,
    fragmentShader: /* glsl */ `
      ${glslNoise}
      uniform float uTime; uniform float uHeat; varying vec3 vN; varying vec3 vP;
      void main(){
        float n = snoise(vP * 90.0 + vec3(0.0, uTime * 1.5, 0.0)) * 0.5 + 0.5;
        float pulse = 0.75 + 0.25 * sin(uTime * 2.3) * sin(uTime * 3.7 + 1.0);
        vec3 hot = vec3(1.0, 0.82, 0.55);
        vec3 warm = vec3(0.91, 0.64, 0.36);
        vec3 dark = vec3(0.25, 0.08, 0.04);
        vec3 col = mix(dark, mix(warm, hot, n * pulse), smoothstep(0.15, 0.55, n * pulse * uHeat + 0.2 * uHeat));
        gl_FragColor = vec4(col * (0.4 + uHeat * 0.9), 1.0);
      }
    `,
  });
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.019, 16, 12), emberMat);
  ember.scale.y = 1.4;
  ember.position.y = STICK_TOP + 0.085;
  stick.add(ember);

  const glowTex = createGlowTexture();
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0,
    }),
  );
  glow.scale.setScalar(0.4);
  glow.position.y = STICK_TOP + 0.085;
  glow.renderOrder = 7;
  stick.add(glow);

  const emberLight = new THREE.PointLight(HERO_COLORS.ember, 0, 3.2, 1.6);
  emberLight.position.y = STICK_TOP + 0.1;
  stick.add(emberLight);

  return { root, ember, emberMat, glow, emberLight, ashPieces };
}
