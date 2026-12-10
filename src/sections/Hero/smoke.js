import * as THREE from 'three';
import { createNoise3D } from '../../lib/noise.js';
import { sampleRing } from '../../lib/moonRing.js';

/**
 * Fumaça de incenso em partículas guiadas por curl noise.
 * - Perto da brasa o fluxo é laminar (fita fina que ondula);
 *   conforme sobe, a turbulência cresce e a fumaça se abre em volutas.
 * - O cursor "sopra": a velocidade do mouse empurra e cria redemoinhos.
 * - Com o scroll (form 0→1) as partículas desenham o anel de fases da lua.
 */
export class Smoke {
  constructor({ count = 2600, pixelRatio = 1 }) {
    this.count = count;
    this.noise = createNoise3D(11);
    this.noise2 = createNoise3D(29);

    const N = count;
    this.pos = new Float32Array(N * 3);
    this.vel = new Float32Array(N * 3);
    this.age = new Float32Array(N).fill(99);
    this.life = new Float32Array(N).fill(1);
    this.seed = new Float32Array(N);
    this.alpha = new Float32Array(N);
    this.size = new Float32Array(N);
    this.warm = new Float32Array(N);
    this.target = new Float32Array(N * 3);
    this.held = new Float32Array(N); // quanto cada partícula está "presa" ao anel
    for (let i = 0; i < N; i++) this.seed[i] = Math.random();

    this.ringUV = sampleRing(N); // 0..200
    this.ptr = 0;
    this.frameDt = 1 / 60;
    this.spawnAcc = 0;
    this.emitting = 0; // 0..1 (acender)
    this.avgLife = 8.5;

    const geo = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.alphaAttr = new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage);
    this.sizeAttr = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
    this.warmAttr = new THREE.BufferAttribute(this.warm, 1).setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('position', this.posAttr);
    geo.setAttribute('aAlpha', this.alphaAttr);
    geo.setAttribute('aSize', this.sizeAttr);
    geo.setAttribute('aWarm', this.warmAttr);
    geo.setAttribute('aSeed', new THREE.BufferAttribute(this.seed, 1));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), 20);

    this.material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uScale: { value: 500 },
        uPixelRatio: { value: pixelRatio },
        uColor: { value: new THREE.Color('#BAC6D6') },
        uCool: { value: new THREE.Color('#7E99B7') },
        uWarm: { value: new THREE.Color('#E8A25C') },
        uGlobal: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute float aAlpha; attribute float aSize; attribute float aWarm; attribute float aSeed;
        uniform float uScale; uniform float uPixelRatio;
        varying float vAlpha; varying float vWarm; varying float vSeed; varying float vH;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = max(1.0, aSize * uScale * uPixelRatio / -mv.z);
          vAlpha = aAlpha; vWarm = aWarm; vSeed = aSeed; vH = position.y;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; uniform vec3 uCool; uniform vec3 uWarm; uniform float uGlobal;
        varying float vAlpha; varying float vWarm; varying float vSeed; varying float vH;
        void main(){
          vec2 c = gl_PointCoord - 0.5;
          // leve deformação por partícula para quebrar o "disco perfeito"
          float ang = vSeed * 6.2831;
          c = mat2(cos(ang), -sin(ang), sin(ang), cos(ang)) * c;
          c.x *= 1.0 + vSeed * 0.5;
          float d = length(c) * 2.0;
          float a = smoothstep(1.0, 0.0, d);
          a *= a;
          vec3 col = mix(uCool, uColor, clamp(vH * 0.25 + 0.5, 0.0, 1.0));
          col = mix(col, uWarm, vWarm);
          gl_FragColor = vec4(col * a * vAlpha * uGlobal, 1.0);
        }
      `,
    });

    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  /** define onde o anel aparece (mundo) */
  setRing(cx, cy, radius) {
    const N = this.count;
    const s = radius / 88;
    for (let i = 0; i < N; i++) {
      this.target[i * 3] = cx + (this.ringUV[i * 2] - 100) * s;
      this.target[i * 3 + 1] = cy - (this.ringUV[i * 2 + 1] - 100) * s;
      this.target[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
    }
  }

  setScale(viewHeightPx, fov) {
    this.material.uniforms.uScale.value = viewHeightPx / (2 * Math.tan((fov * Math.PI) / 360));
  }

  spawn(i, e) {
    const j = i * 3;
    const r = this.seed[i];
    this.pos[j] = e.x + (Math.random() - 0.5) * 0.006;
    this.pos[j + 1] = e.y + 0.012 + Math.random() * this.frameDt * 0.3; // espalha no sub-frame (sem "contas")
    this.pos[j + 2] = e.z + (Math.random() - 0.5) * 0.006;
    this.vel[j] = 0;
    this.vel[j + 1] = 0.25;
    this.vel[j + 2] = 0;
    this.age[i] = 0;
    this.life[i] = this.avgLife * (0.65 + r * 0.7);
    this.held[i] = 0;
  }

  /**
   * @param dt     delta (s)
   * @param t      tempo (s)
   * @param e      Vector3 posição da brasa
   * @param mouse  { x, y, vx, vy, active }  em coordenadas de mundo (plano z=0)
   * @param form   0..1 formação do anel
   * @param dissolve 0..1 turbulência extra (desfazer)
   */
  update(dt, t, e, mouse, form, dissolve) {
    dt = Math.min(dt, 1 / 30);
    this.frameDt = dt;
    const N = this.count;
    const { pos, vel, age, life, seed, alpha, size, warm, target, held } = this;
    const n1 = this.noise, n2 = this.noise2;

    // emissão: diminui enquanto o anel está formado (o anel "segura" a fumaça)
    const rate = (N / this.avgLife) * this.emitting * (1 - form * 0.85);
    this.spawnAcc += rate * dt;
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      // procura um slot livre ou livre do anel, a partir do ponteiro
      let k = 0, i = this.ptr;
      while (k < 24 && held[i] > 0.6 && age[i] < life[i]) { i = (i + 1) % N; k++; }
      this.spawn(i, e);
      this.ptr = (i + 1) % N;
    }

    const freq = 1.15;
    const tz = t * 0.11;
    const eps = 0.08;
    const mR = 1.0;
    const mR2 = mR * mR;
    const turbBoost = 1 + dissolve * 2.2;

    for (let i = 0; i < N; i++) {
      if (age[i] >= life[i]) {
        alpha[i] = 0;
        continue;
      }
      const j = i * 3;
      let x = pos[j], y = pos[j + 1], z = pos[j + 2];
      const a = age[i] / life[i];
      const h = Math.max(0, y - e.y);
      const sd = seed[i];

      // ---- campo de curl noise (2D + deriva em z) ----
      const lam = Math.min(1, h / 1.1); // 0 = laminar, 1 = turbulento
      // cada partícula "enxerga" o campo um pouco defasado conforme sobe:
      // a fita única se abre em vários filamentos (difusão)
      const tzp = tz + (sd - 0.5) * lam * 0.9;
      const nx = x * freq, ny = y * freq - t * 0.22;
      const dNdy = (n1(nx, ny + eps, tzp) - n1(nx, ny - eps, tzp)) / (2 * eps);
      const dNdx = (n1(nx + eps, ny, tzp) - n1(nx - eps, ny, tzp)) / (2 * eps);
      const turb = (0.06 + lam * lam * 0.95) * turbBoost;
      // ondulação coerente da fita logo acima da brasa
      const sway = Math.sin(t * 0.9 - h * 3.2) * 0.07 * (1 - lam) + n2(t * 0.15, h * 0.6, 3) * 0.12;
      const tvx = dNdy * turb + sway + (sd - 0.5) * 0.22 * lam;
      const tvy = 0.26 + 0.1 * (1 - a) - dNdx * turb * 0.6;
      const tvz = n2(x * 0.7, y * 0.7, tz + 5) * turb * 0.5;
      const k = Math.min(1, dt * 2.4);
      vel[j] += (tvx - vel[j]) * k;
      vel[j + 1] += (tvy - vel[j + 1]) * k;
      vel[j + 2] += (tvz - vel[j + 2]) * k;

      // ---- sopro do cursor ----
      if (mouse.active) {
        const dx = x - mouse.x, dy = y - mouse.y;
        const d2 = dx * dx + dy * dy;
        if (d2 < mR2) {
          const d = Math.sqrt(d2) + 1e-4;
          const f = (1 - d / mR) ** 2;
          const swirl = 2.2 * f;
          vel[j] += (mouse.vx * 1.6 * f + (-dy / d) * swirl + (dx / d) * 0.9 * f) * dt * 6;
          vel[j + 1] += (mouse.vy * 1.6 * f + (dx / d) * swirl + (dy / d) * 0.9 * f) * dt * 6;
          vel[j + 2] += (sd - 0.5) * f * dt * 4;
        }
      }

      // ---- formação do anel ----
      let hold = held[i];
      if (form > 0.001 && age[i] > 0.25) {
        hold += (form - hold) * Math.min(1, dt * (1.2 + sd * 1.6));
      } else {
        hold += (0 - hold) * Math.min(1, dt * 2.0);
      }
      held[i] = hold;

      x += vel[j] * dt;
      y += vel[j + 1] * dt;
      z += vel[j + 2] * dt;

      if (hold > 0.001) {
        const p = Math.min(1, dt * 3.2) * hold;
        const wob = Math.sin(t * 1.3 + sd * 40) * 0.006;
        x += (target[j] + wob - x) * p;
        y += (target[j + 1] + wob - y) * p;
        z += (target[j + 2] - z) * p;
        vel[j] *= 1 - hold * 0.5;
        vel[j + 1] *= 1 - hold * 0.5;
        age[i] += dt * (1 - hold * 0.97);
      } else {
        age[i] += dt;
      }

      pos[j] = x; pos[j + 1] = y; pos[j + 2] = z;

      // ---- aparência ----
      // 78% das partículas formam filamentos finos (as volutas); o resto é névoa larga e tênue
      const haze = sd < 0.22;
      const fadeIn = Math.min(1, a / 0.03);
      const fadeOut = (1 - a) ** 1.4;
      let al, sz;
      if (haze) {
        al = fadeIn * fadeOut * 0.03 * lam;
        sz = 0.1 + Math.pow(a, 0.7) * 0.9;
      } else {
        al = fadeIn * fadeOut * (0.04 + lam * 0.06);
        sz = 0.032 + Math.pow(a, 0.8) * (0.1 + sd * 0.12) * (1 + lam * 2.4);
      }
      if (h < 0.05) al *= h / 0.05;
      // no anel: traço fino e luminoso
      al += ((haze ? 0.03 : 0.22) - al) * hold;
      sz += ((haze ? 0.14 : 0.045 + sd * 0.02) - sz) * hold;
      alpha[i] = al * (1 - dissolve * 0.35);
      size[i] = sz;
      warm[i] = Math.max(0, 1 - h / 0.22) * 0.8 * (1 - hold);
    }

    this.posAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.warmAttr.needsUpdate = true;
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
