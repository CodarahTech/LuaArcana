import * as THREE from 'three';
import { createNoise3D } from './noise3d';
import { computeSmokeAppearance, createSmokeMaterial, sampleRingPoints } from './smokeMaterial';

export interface SmokeMouseState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  active: boolean;
  lastMove: number;
}

export class Smoke {
  readonly count: number;
  readonly material: THREE.ShaderMaterial;
  readonly points: THREE.Points;
  avgLife = 8.5;
  emitting = 0;

  private readonly noise = createNoise3D(11);
  private readonly noise2 = createNoise3D(29);
  private readonly pos: Float32Array;
  private readonly vel: Float32Array;
  private readonly age: Float32Array;
  private readonly life: Float32Array;
  private readonly seed: Float32Array;
  private readonly alpha: Float32Array;
  private readonly size: Float32Array;
  private readonly warm: Float32Array;
  private readonly target: Float32Array;
  private readonly held: Float32Array;
  private readonly ringUV: Float32Array;
  private readonly posAttr: THREE.BufferAttribute;
  private readonly alphaAttr: THREE.BufferAttribute;
  private readonly sizeAttr: THREE.BufferAttribute;
  private readonly warmAttr: THREE.BufferAttribute;
  private ptr = 0;
  private frameDt = 1 / 60;
  private spawnAcc = 0;

  constructor({ count = 1400, pixelRatio = 1 } = {}) {
    this.count = count;
    this.pos = new Float32Array(count * 3);
    this.vel = new Float32Array(count * 3);
    this.age = new Float32Array(count).fill(99);
    this.life = new Float32Array(count).fill(1);
    this.seed = new Float32Array(count);
    this.alpha = new Float32Array(count);
    this.size = new Float32Array(count);
    this.warm = new Float32Array(count);
    this.target = new Float32Array(count * 3);
    this.held = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      this.seed[i] = Math.random();
    }
    this.ringUV = sampleRingPoints(count);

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

    this.material = createSmokeMaterial(pixelRatio);
    this.points = new THREE.Points(geo, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
  }

  setRing(cx: number, cy: number, radius: number) {
    const s = radius / 88;
    for (let i = 0; i < this.count; i += 1) {
      this.target[i * 3] = cx + ((this.ringUV[i * 2] ?? 100) - 100) * s;
      this.target[i * 3 + 1] = cy - ((this.ringUV[i * 2 + 1] ?? 100) - 100) * s;
      this.target[i * 3 + 2] = (Math.random() - 0.5) * 0.04;
    }
  }

  setScale(viewHeightPx: number, fov: number) {
    const uniform = this.material.uniforms.uScale;
    if (uniform) {
      uniform.value = viewHeightPx / (2 * Math.tan((fov * Math.PI) / 360));
    }
  }

  private spawn(i: number, emitter: THREE.Vector3) {
    const j = i * 3;
    const r = this.seed[i] ?? 0;
    this.pos[j] = emitter.x + (Math.random() - 0.5) * 0.006;
    this.pos[j + 1] = emitter.y + 0.012 + Math.random() * this.frameDt * 0.3;
    this.pos[j + 2] = emitter.z + (Math.random() - 0.5) * 0.006;
    this.vel[j] = 0;
    this.vel[j + 1] = 0.25;
    this.vel[j + 2] = 0;
    this.age[i] = 0;
    this.life[i] = this.avgLife * (0.65 + r * 0.7);
    this.held[i] = 0;
  }

  update(
    rawDt: number,
    t: number,
    emitter: THREE.Vector3,
    mouse: SmokeMouseState,
    form: number,
    dissolve: number,
  ) {
    const dt = Math.min(rawDt, 1 / 30);
    this.frameDt = dt;
    const rate = (this.count / this.avgLife) * this.emitting * (1 - form * 0.85);
    this.spawnAcc += rate * dt;
    while (this.spawnAcc >= 1) {
      this.spawnAcc -= 1;
      let k = 0;
      let i = this.ptr;
      while (k < 24 && (this.held[i] ?? 0) > 0.6 && (this.age[i] ?? 0) < (this.life[i] ?? 1)) {
        i = (i + 1) % this.count;
        k += 1;
      }
      this.spawn(i, emitter);
      this.ptr = (i + 1) % this.count;
    }
    for (let i = 0; i < this.count; i += 1) {
      this.stepParticle(i, dt, t, emitter, mouse, form, dissolve);
    }
    this.posAttr.needsUpdate = true;
    this.alphaAttr.needsUpdate = true;
    this.sizeAttr.needsUpdate = true;
    this.warmAttr.needsUpdate = true;
  }

  private stepParticle(
    i: number,
    dt: number,
    t: number,
    emitter: THREE.Vector3,
    mouse: SmokeMouseState,
    form: number,
    dissolve: number,
  ) {
    const lifeVal = this.life[i] ?? 1;
    const ageVal = this.age[i] ?? 99;
    if (ageVal >= lifeVal) {
      this.alpha[i] = 0;
      return;
    }
    const j = i * 3;
    const sd = this.seed[i] ?? 0;
    const a = ageVal / lifeVal;
    const h = Math.max(0, (this.pos[j + 1] ?? 0) - emitter.y);
    const lam = Math.min(1, h / 1.1);
    const [vx, vy, vz] = this.computeVelocity(i, dt, t, a, lam, h, sd, mouse, dissolve);
    let hold = this.held[i] ?? 0;
    if (form > 0.001 && ageVal > 0.25) {
      hold += (form - hold) * Math.min(1, dt * (1.2 + sd * 1.6));
    } else {
      hold += -hold * Math.min(1, dt * 2.0);
    }
    this.held[i] = hold;
    let x = (this.pos[j] ?? 0) + vx * dt;
    let y = (this.pos[j + 1] ?? 0) + vy * dt;
    let z = (this.pos[j + 2] ?? 0) + vz * dt;
    let nextVx = vx;
    let nextVy = vy;
    if (hold > 0.001) {
      const p = Math.min(1, dt * 3.2) * hold;
      const wob = Math.sin(t * 1.3 + sd * 40) * 0.006;
      x += ((this.target[j] ?? 0) + wob - x) * p;
      y += ((this.target[j + 1] ?? 0) + wob - y) * p;
      z += ((this.target[j + 2] ?? 0) - z) * p;
      nextVx *= 1 - hold * 0.5;
      nextVy *= 1 - hold * 0.5;
      this.age[i] = ageVal + dt * (1 - hold * 0.97);
    } else {
      this.age[i] = ageVal + dt;
    }
    this.vel[j] = nextVx;
    this.vel[j + 1] = nextVy;
    this.vel[j + 2] = vz;
    this.pos[j] = x;
    this.pos[j + 1] = y;
    this.pos[j + 2] = z;
    const [al, sz, wm] = computeSmokeAppearance(a, lam, h, sd, hold, dissolve);
    this.alpha[i] = al;
    this.size[i] = sz;
    this.warm[i] = wm;
  }

  private computeVelocity(
    i: number,
    dt: number,
    t: number,
    a: number,
    lam: number,
    h: number,
    sd: number,
    mouse: SmokeMouseState,
    dissolve: number,
  ): [number, number, number] {
    const j = i * 3;
    const x = this.pos[j] ?? 0;
    const y = this.pos[j + 1] ?? 0;
    const tzp = t * 0.11 + (sd - 0.5) * lam * 0.9;
    const nx = x * 1.15;
    const ny = y * 1.15 - t * 0.22;
    const eps = 0.08;
    const dNdy = (this.noise(nx, ny + eps, tzp) - this.noise(nx, ny - eps, tzp)) / (2 * eps);
    const dNdx = (this.noise(nx + eps, ny, tzp) - this.noise(nx - eps, ny, tzp)) / (2 * eps);
    const turb = (0.06 + lam * lam * 0.95) * (1 + dissolve * 2.2);
    const sway =
      Math.sin(t * 0.9 - h * 3.2) * 0.07 * (1 - lam) + this.noise2(t * 0.15, h * 0.6, 3) * 0.12;
    const k = Math.min(1, dt * 2.4);
    let vx =
      (this.vel[j] ?? 0) + (dNdy * turb + sway + (sd - 0.5) * 0.22 * lam - (this.vel[j] ?? 0)) * k;
    let vy =
      (this.vel[j + 1] ?? 0) +
      (0.26 + 0.1 * (1 - a) - dNdx * turb * 0.6 - (this.vel[j + 1] ?? 0)) * k;
    let vz =
      (this.vel[j + 2] ?? 0) +
      (this.noise2(x * 0.7, y * 0.7, t * 0.11 + 5) * turb * 0.5 - (this.vel[j + 2] ?? 0)) * k;
    if (mouse.active) {
      const dx = x - mouse.x;
      const dy = y - mouse.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < 1.0) {
        const d = Math.sqrt(d2) + 1e-4;
        const f = (1 - d) ** 2;
        const swirl = 2.2 * f;
        vx += (mouse.vx * 1.6 * f + (-dy / d) * swirl + (dx / d) * 0.9 * f) * dt * 6;
        vy += (mouse.vy * 1.6 * f + (dx / d) * swirl + (dy / d) * 0.9 * f) * dt * 6;
        vz += (sd - 0.5) * f * dt * 4;
      }
    }
    return [vx, vy, vz];
  }

  dispose() {
    this.points.geometry.dispose();
    this.material.dispose();
  }
}
