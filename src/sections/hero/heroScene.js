import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { glslNoise } from '../../lib/noise.js';
import { Smoke } from './smoke.js';

const COL = {
  night: new THREE.Color('#0A0C14'),
  indigo: new THREE.Color('#121831'),
  brand: new THREE.Color('#287097'),
  mist: new THREE.Color('#7E99B7'),
  silver: new THREE.Color('#BAC6D6'),
  ember: new THREE.Color('#E8A25C'),
};

const WATER_Y = -1.28;

/**
 * Cena noturna do hero: céu índigo com estrelas, lua cheia com halo,
 * espelho d'água, névoa baixa e um incenso aceso no centro.
 */
export function createHeroScene(canvas, { mobile = false, reduced = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: !mobile,
    powerPreference: 'high-performance',
  });
  const dpr = Math.min(window.devicePixelRatio || 1, mobile ? 1 : 1.5);
  renderer.setPixelRatio(dpr);
  renderer.setClearColor(COL.night, 1);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 400);
  const camBase = new THREE.Vector3(0, 0.55, 8);
  const lookAt = new THREE.Vector3(0, 0.45, 0);
  camera.position.copy(camBase);

  const uTime = { value: 0 };
  const uIntro = { value: 0 }; // 0 → 1 quando o usuário entra

  // ---------------- CÉU ----------------
  const moonPos = new THREE.Vector3(-7.4, 6.2, -34);
  const moonDir = moonPos.clone().sub(camBase).normalize();
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(180, 48, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uTime, uIntro,
        uMoonDir: { value: moonDir },
        uTop: { value: new THREE.Color('#06070d') },
        uHorizon: { value: new THREE.Color('#1a2250') },
        uBrand: { value: COL.brand },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
      `,
      fragmentShader: /* glsl */ `
        ${glslNoise}
        uniform vec3 uTop; uniform vec3 uHorizon; uniform vec3 uBrand; uniform vec3 uMoonDir; uniform float uTime; uniform float uIntro;
        varying vec3 vDir;
        void main(){
          vec3 d = normalize(vDir);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(uHorizon, uTop, smoothstep(-0.02, 0.55, h));
          // nuvens altas, muito tênues
          float n = fbm(vec3(d.x * 2.2 + uTime * 0.004, d.y * 5.0, d.z * 2.2));
          col += vec3(0.05, 0.07, 0.13) * smoothstep(0.1, 0.7, n) * smoothstep(0.0, 0.35, h) * (1.0 - smoothstep(0.5, 0.9, h));
          // brilho da lua no céu
          float m = max(dot(d, uMoonDir), 0.0);
          col += uBrand * (pow(m, 18.0) * 0.55 + pow(m, 4.0) * 0.12) * uIntro;
          // faixa de névoa no horizonte
          col += vec3(0.08, 0.1, 0.2) * exp(-abs(h) * 22.0) * 0.6;
          gl_FragColor = vec4(col * (0.35 + 0.65 * uIntro), 1.0);
        }
      `,
    })
  );
  scene.add(sky);

  // ---------------- ESTRELAS ----------------
  {
    const N = mobile ? 900 : 2200;
    const pos = new Float32Array(N * 3);
    const aSize = new Float32Array(N);
    const aPhase = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      const u = Math.random() * Math.PI * 2;
      const y = Math.pow(Math.random(), 0.7) * 0.95 + 0.03;
      const r = Math.sqrt(1 - y * y);
      pos.set([Math.cos(u) * r * 160, y * 160, Math.sin(u) * r * 160], i * 3);
      aSize[i] = Math.random() < 0.04 ? 2.6 + Math.random() * 2 : 0.7 + Math.random() * 1.4;
      aPhase[i] = Math.random() * 100;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    g.setAttribute('aPhase', new THREE.BufferAttribute(aPhase, 1));
    const stars = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: { uTime, uIntro, uPR: { value: dpr } },
        vertexShader: /* glsl */ `
          attribute float aSize; attribute float aPhase; uniform float uTime; uniform float uPR;
          varying float vTw; varying float vBig;
          void main(){
            vec4 mv = modelViewMatrix * vec4(position,1.0);
            gl_Position = projectionMatrix * mv;
            vTw = 0.55 + 0.45 * sin(uTime * (0.6 + fract(aPhase) * 2.2) + aPhase);
            vBig = step(2.5, aSize);
            gl_PointSize = aSize * uPR * (0.8 + 0.4 * vTw);
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uIntro; varying float vTw; varying float vBig;
          void main(){
            vec2 c = gl_PointCoord - 0.5;
            float d = length(c);
            float a = smoothstep(0.5, 0.0, d);
            // estrelas maiores ganham uma cruz de difração
            float cross = vBig * (smoothstep(0.06, 0.0, abs(c.x)) + smoothstep(0.06, 0.0, abs(c.y))) * smoothstep(0.5, 0.0, d) * 0.6;
            vec3 col = mix(vec3(0.72, 0.8, 1.0), vec3(1.0), vTw);
            gl_FragColor = vec4(col * (a * a + cross) * vTw * uIntro, 1.0);
          }
        `,
      })
    );
    stars.renderOrder = 1;
    scene.add(stars);
  }

  // ---------------- LUA ----------------
  const MOON_R = 2.9;
  const HALO = 7.5; // plano = raio * HALO
  const moonMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime, uIntro,
      uScale: { value: HALO },
      uBrand: { value: COL.brand },
      uPhase: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
    `,
    fragmentShader: /* glsl */ `
      ${glslNoise}
      uniform float uTime; uniform float uIntro; uniform float uScale; uniform vec3 uBrand;
      varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * uScale;
        float r = length(p);
        float disk = smoothstep(1.0, 0.992, r);
        // superfície: mares e crateras suaves
        vec3 sp = vec3(p * 0.85, 2.0);
        float n = fbm(sp + vec3(4.1, 1.7, 0.0));
        float maria = smoothstep(-0.15, 0.55, n);
        float fine = fbm(vec3(p * 4.0, 7.0)) * 0.5 + 0.5;
        vec3 surf = mix(vec3(0.93, 0.94, 0.96), vec3(0.66, 0.71, 0.8), maria * 0.5 + fine * 0.12);
        // escurecimento de borda + degradê da marca (azul embaixo-esquerda → branco)
        float z = sqrt(max(0.0, 1.0 - r * r));
        surf *= 0.72 + 0.28 * z;
        float g = smoothstep(-1.2, 1.2, -p.x * 0.7 - p.y);
        surf = mix(surf, surf * vec3(0.55, 0.75, 0.95), g * 0.45);
        // halo
        float e = max(r - 1.0, 0.0);
        float halo = exp(-e * 1.4) * 0.22 + exp(-e * 9.0) * 0.28;
        vec3 haloCol = mix(uBrand, vec3(1.0), exp(-e * 3.5));
        float ang = atan(p.y, p.x);
        float rays = 0.8 + 0.2 * sin(ang * 13.0 + uTime * 0.07) * sin(ang * 7.0 - uTime * 0.05 + 1.3);
        float edge = 1.0 - smoothstep(uScale * 0.3, uScale * 0.5, r);
        vec3 col = surf * disk * 0.86 + haloCol * halo * rays * (1.0 - disk) * edge;
        gl_FragColor = vec4(col * uIntro, 1.0);
      }
    `,
  });
  const moon = new THREE.Mesh(new THREE.PlaneGeometry(MOON_R * HALO, MOON_R * HALO), moonMat);
  moon.position.copy(moonPos);
  moon.renderOrder = 2;
  scene.add(moon);

  // ---------------- ESPELHO D'ÁGUA ----------------
  const WaterShader = {
    name: 'LuaWater',
    uniforms: {
      color: { value: null },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      uTime: { value: 0 },
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vWorld;
      void main(){
        vUv = textureMatrix * vec4(position, 1.0);
        vWorld = (modelMatrix * vec4(position, 1.0)).xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${glslNoise}
      uniform sampler2D tDiffuse; uniform vec3 color; uniform float uTime;
      varying vec4 vUv; varying vec3 vWorld;
      void main(){
        vec2 w = vWorld.xz;
        float n1 = snoise(vec3(w.x * 0.35, w.y * 1.6 - uTime * 0.12, uTime * 0.08));
        float n2 = snoise(vec3(w.x * 1.6, w.y * 5.0 + uTime * 0.35, uTime * 0.25));
        vec4 uv = vUv;
        uv.x += (n1 * 0.7 + n2 * 0.3) * 0.045 * uv.w;
        uv.y += n2 * 0.012 * uv.w;
        vec3 refl = texture2DProj(tDiffuse, uv).rgb;
        float dist = length(vWorld - cameraPosition);
        float fres = clamp(1.0 - abs(normalize(cameraPosition - vWorld).y), 0.0, 1.0);
        vec3 base = vec3(0.012, 0.016, 0.035);
        vec3 col = base + refl * color * (0.25 + 0.55 * fres);
        // brilho fino das ondinhas
        col += vec3(0.5, 0.6, 0.75) * smoothstep(0.62, 0.9, n2) * 0.05 * fres;
        col *= smoothstep(0.0, 6.0, dist);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  };
  const mirrorScale = mobile ? 0.25 : 0.4;
  const mirror = new Reflector(new THREE.PlaneGeometry(400, 400), {
    textureWidth: 512,
    textureHeight: 512,
    clipBias: 0.003,
    color: 0x9fb2c9,
    shader: WaterShader,
    multisample: 0,
  });
  mirror.rotation.x = -Math.PI / 2;
  mirror.position.y = WATER_Y;
  mirror.material.uniforms.uTime = uTime;
  scene.add(mirror);

  // ---------------- NÉVOA BAIXA ----------------
  const mistMat = (alpha, speed, scale) =>
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: { uTime, uIntro, uAlpha: { value: alpha }, uSpeed: { value: speed }, uScaleN: { value: scale }, uCol: { value: COL.mist } },
      vertexShader: /* glsl */ `
        varying vec2 vUv; varying vec3 vW;
        void main(){ vUv = uv; vW = (modelMatrix*vec4(position,1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
      `,
      fragmentShader: /* glsl */ `
        ${glslNoise}
        uniform float uTime; uniform float uIntro; uniform float uAlpha; uniform float uSpeed; uniform float uScaleN; uniform vec3 uCol;
        varying vec2 vUv; varying vec3 vW;
        void main(){
          vec2 p = vec2(vW.x * 0.12 * uScaleN + uTime * uSpeed, vUv.y * 1.4);
          float n = fbm(vec3(p, uTime * 0.03 + uScaleN));
          float m = smoothstep(-0.15, 0.6, n);
          float v = smoothstep(0.0, 0.25, vUv.y) * (1.0 - smoothstep(0.35, 1.0, vUv.y));
          float hfade = smoothstep(0.0, 0.2, vUv.x) * (1.0 - smoothstep(0.8, 1.0, vUv.x));
          gl_FragColor = vec4(uCol * m * v * hfade * uAlpha * (0.4 + 0.6 * uIntro), 1.0);
        }
      `,
    });
  const mists = [];
  [
    [-3, 1.5, 0.22, 0.012, 1.0, 40],
    [-9, 2.3, 0.2, -0.008, 1.7, 70],
    [-18, 3.4, 0.16, 0.006, 2.3, 110],
    [1.6, 0.9, 0.1, 0.016, 3.1, 20],
  ].forEach(([z, hgt, a, s, sc, w]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, hgt), mistMat(a, s, sc));
    m.position.set(0, WATER_Y + hgt * 0.32, z);
    m.renderOrder = 6;
    scene.add(m);
    mists.push(m);
  });

  // ---------------- INCENSO ----------------
  const incense = new THREE.Group();
  incense.position.set(0, -0.98, 0);
  scene.add(incense);

  // luzes
  scene.add(new THREE.HemisphereLight(0x2a3a66, 0x05060a, 0.9));
  const moonLight = new THREE.DirectionalLight(0xbcd0ee, 2.2);
  moonLight.position.set(-2, 8, -12);
  scene.add(moonLight);
  const fill = new THREE.DirectionalLight(0x6f8fbf, 0.35);
  fill.position.set(4, 2, 6);
  scene.add(fill);

  // incensário: prato cerâmico baixo com uma lua crescente em relevo
  const dishProfile = [
    [0.0, 0.0], [0.3, 0.0], [0.42, 0.015], [0.47, 0.05], [0.48, 0.085], [0.46, 0.095],
    [0.43, 0.07], [0.36, 0.05], [0.12, 0.045], [0.05, 0.06], [0.045, 0.11], [0.0, 0.115],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  const ceramic = new THREE.MeshStandardMaterial({ color: 0x1b2032, roughness: 0.42, metalness: 0.15 });
  const dish = new THREE.Mesh(new THREE.LatheGeometry(dishProfile, 64), ceramic);
  incense.add(dish);
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(0.47, 0.006, 8, 96),
    new THREE.MeshStandardMaterial({ color: 0xbac6d6, roughness: 0.25, metalness: 0.9 })
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.088;
  incense.add(rim);
  // cinzas caídas no prato
  const ashMat = new THREE.MeshStandardMaterial({ color: 0x6b6763, roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const a = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.05 + Math.random() * 0.05, 6), ashMat);
    const ang = 0.4 + Math.random() * 0.9, rr = 0.16 + Math.random() * 0.18;
    a.position.set(Math.cos(ang) * rr, 0.058, Math.sin(ang) * rr);
    a.rotation.set(Math.PI / 2, 0, Math.random() * Math.PI);
    incense.add(a);
  }

  // vareta
  const stick = new THREE.Group();
  stick.position.set(0, 0.1, 0);
  stick.rotation.z = -0.13;
  stick.rotation.x = 0.06;
  incense.add(stick);
  const bamboo = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0105, 0.0115, 0.5, 10),
    new THREE.MeshStandardMaterial({ color: 0xa47e55, roughness: 0.7 })
  );
  bamboo.position.y = 0.25 - 0.06;
  stick.add(bamboo);
  const STICK_TOP = 1.72;
  const coat = new THREE.Mesh(
    new THREE.CylinderGeometry(0.019, 0.021, STICK_TOP - 0.36, 12, 1),
    new THREE.MeshStandardMaterial({ color: 0x2c1c17, roughness: 0.95 })
  );
  coat.position.y = 0.36 + (STICK_TOP - 0.36) / 2;
  stick.add(coat);
  const ash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.016, 0.0185, 0.07, 12),
    new THREE.MeshStandardMaterial({ color: 0x77726d, roughness: 1 })
  );
  ash.position.y = STICK_TOP + 0.035;
  stick.add(ash);

  // brasa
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

  // halo da brasa (sprite)
  const glowTex = (() => {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,220,170,1)');
    gr.addColorStop(0.12, 'rgba(232,162,92,0.75)');
    gr.addColorStop(0.4, 'rgba(232,140,70,0.18)');
    gr.addColorStop(1, 'rgba(232,140,70,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 })
  );
  glow.scale.setScalar(0.4);
  glow.position.y = STICK_TOP + 0.085;
  glow.renderOrder = 7;
  stick.add(glow);
  const emberLight = new THREE.PointLight(COL.ember, 0, 3.2, 1.6);
  emberLight.position.y = STICK_TOP + 0.1;
  stick.add(emberLight);

  // ---------------- FUMAÇA ----------------
  const smoke = new Smoke({ count: reduced ? 450 : mobile ? 650 : 1400, pixelRatio: dpr });
  scene.add(smoke.points);

  // ---------------- PARTÍCULAS DE BRILHO NO AR ----------------
  const motes = (() => {
    const N = mobile ? 60 : 140;
    const p = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) p.set([(Math.random() - 0.5) * 14, WATER_Y + Math.random() * 5, -Math.random() * 10 + 2], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const m = new THREE.Points(
      g,
      new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uTime, uIntro, uPR: { value: dpr } },
        vertexShader: /* glsl */ `
          uniform float uTime; uniform float uPR; varying float vA;
          void main(){
            vec3 p = position;
            p.y += mod(uTime * 0.05 + p.x * 3.1, 5.0) - 2.5 + 2.5;
            p.y = mod(p.y + 1.28, 5.0) - 1.28;
            p.x += sin(uTime * 0.2 + p.z) * 0.2;
            vec4 mv = modelViewMatrix * vec4(p,1.0);
            gl_Position = projectionMatrix * mv;
            vA = 0.5 + 0.5 * sin(uTime * 1.2 + position.x * 10.0);
            gl_PointSize = uPR * 18.0 / -mv.z;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform float uIntro; varying float vA;
          void main(){ float d = length(gl_PointCoord-0.5); float a = smoothstep(0.5,0.0,d);
            gl_FragColor = vec4(vec3(0.75,0.82,0.95) * a * a * vA * 0.5 * uIntro, 1.0); }
        `,
      })
    );
    m.renderOrder = 8;
    return m;
  })();
  scene.add(motes);

  // ---------------- ESTADO / INTERAÇÃO ----------------
  const state = {
    progress: 0, // scroll do hero 0..1
    form: 0,
    dissolve: 0,
    pointer: new THREE.Vector2(0, 0), // -1..1
    pointerTarget: new THREE.Vector2(0, 0),
    gyro: null,
    heat: 0,
    running: true,
    width: 1,
    height: 1,
  };
  const mouse = { x: 0, y: 0, vx: 0, vy: 0, active: false, lastMove: 0 };
  const ray = new THREE.Raycaster();
  const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const hit = new THREE.Vector3();
  const ndc = new THREE.Vector2();
  let lastWorld = null;

  function onPointer(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    state.pointerTarget.copy(ndc);
    ray.setFromCamera(ndc, camera);
    if (ray.ray.intersectPlane(plane, hit)) {
      const now = performance.now();
      if (lastWorld) {
        const dt = Math.max(8, now - lastWorld.t) / 1000;
        const vx = (hit.x - lastWorld.x) / dt, vy = (hit.y - lastWorld.y) / dt;
        mouse.vx += (THREE.MathUtils.clamp(vx, -12, 12) - mouse.vx) * 0.5;
        mouse.vy += (THREE.MathUtils.clamp(vy, -12, 12) - mouse.vy) * 0.5;
      }
      mouse.x = hit.x; mouse.y = hit.y;
      mouse.active = true;
      mouse.lastMove = now;
      lastWorld = { x: hit.x, y: hit.y, t: now };
    }
  }
  let pendingPointer;
  const pm = (event) => {
    if (state.running && !reduced) pendingPointer = event;
  };
  window.addEventListener('pointermove', pm, { passive: true });

  // ---------------- TAMANHO ----------------
  const ringInfo = { cx: 0, cy: 1.95, r: 1.3 };
  function resize() {
    const w = canvas.clientWidth || window.innerWidth;
    const h = canvas.clientHeight || window.innerHeight;
    state.width = w; state.height = h;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // em telas em pé, afasta a câmera para caber a cena
    camera.fov = w / h < 0.8 ? 42 : 35;
    camera.updateProjectionMatrix();
    // em telas em pé, a lua chega mais perto do centro para não ser cortada
    moonPos.x = w / h < 0.8 ? -3.4 : -7.4;
    moon.position.copy(moonPos);
    moonDir.copy(moonPos).sub(camBase).normalize();
    const rt = mirror.getRenderTarget();
    const reflectionScale = Math.min(dpr * mirrorScale, 512 / Math.max(w, h));
    rt.setSize(Math.max(1, Math.round(w * reflectionScale)), Math.max(1, Math.round(h * reflectionScale)));
    smoke.setScale(h, camera.fov);
    // anel cabe na largura visível no plano z=0
    const dist = camBase.z;
    const halfH = Math.tan((camera.fov * Math.PI) / 360) * dist;
    const halfW = halfH * camera.aspect;
    ringInfo.r = Math.min(0.7, halfW * 0.6, halfH * 0.32);
    ringInfo.cy = lookAt.y + halfH * 0.48;
    smoke.setRing(ringInfo.cx, ringInfo.cy, ringInfo.r);
  }
  resize();
  window.addEventListener('resize', resize);

  // ---------------- LOOP ----------------
  const clock = { last: performance.now(), elapsedTime: 0, getDelta() { const n = performance.now(); const d = (n - this.last) / 1000; this.last = n; this.elapsedTime += d; return d; } };
  const emitterPos = new THREE.Vector3();
  let elapsed = 0;
  let autoT = 0;

  function frame() {
    if (!state.running) return;
    if (mobile && performance.now() - clock.last < 32) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    if (pendingPointer) {
      onPointer(pendingPointer.clientX, pendingPointer.clientY);
      pendingPointer = null;
    }
    elapsed += dt;
    uTime.value = elapsed;

    // mouse "esfria" quando parado
    if (performance.now() - mouse.lastMove > 120) {
      mouse.vx *= 0.9; mouse.vy *= 0.9;
    }

    // parallax da câmera (mouse, giroscópio ou automático)
    autoT += dt;
    let px = state.pointer.x, py = state.pointer.y;
    if (state.gyro) {
      state.pointerTarget.set(state.gyro.x, state.gyro.y);
    } else if (mobile && !reduced) {
      state.pointerTarget.set(Math.sin(autoT * 0.25) * 0.5, Math.sin(autoT * 0.17) * 0.3);
    }
    const ease = reduced ? 0.02 : 0.045;
    state.pointer.lerp(state.pointerTarget, ease);
    px = state.pointer.x; py = state.pointer.y;
    const p = state.progress;
    camera.position.set(
      camBase.x + px * 0.42,
      camBase.y + py * 0.2 + p * 0.25,
      camBase.z - p * 0.9
    );
    camera.lookAt(lookAt.x + px * 0.08, lookAt.y + p * 0.35, lookAt.z);

    // incenso flutua devagar
    incense.position.y = -0.98 + Math.sin(elapsed * 0.6) * 0.035;
    incense.rotation.y = Math.sin(elapsed * 0.2) * 0.25 + 0.4;
    incense.rotation.z = Math.sin(elapsed * 0.45) * 0.015;

    // brasa
    const pulse = 0.82 + 0.18 * Math.sin(elapsed * 2.3) * Math.sin(elapsed * 3.7 + 1);
    emberMat.uniforms.uHeat.value = state.heat;
    glow.material.opacity = state.heat * (0.7 + 0.3 * pulse);
    glow.scale.setScalar(0.32 + 0.1 * pulse * state.heat);
    emberLight.intensity = state.heat * 1.3 * pulse;

    // fumaça
    ember.getWorldPosition(emitterPos);
    smoke.emitting = state.heat;
    smoke.update(dt, elapsed, emitterPos, mouse, state.form, state.dissolve);

    renderer.render(scene, camera);
  }

  // posição na tela da lua (para a transição do loader)
  function moonScreen() {
    camera.updateMatrixWorld();
    const c = moonPos.clone().project(camera);
    const edge = moonPos.clone().add(new THREE.Vector3(MOON_R, 0, 0)).project(camera);
    const w = state.width, h = state.height;
    return {
      x: (c.x * 0.5 + 0.5) * w,
      y: (-c.y * 0.5 + 0.5) * h,
      r: Math.abs(edge.x - c.x) * 0.5 * w,
    };
  }

  function ringScreen() {
    const c = new THREE.Vector3(ringInfo.cx, ringInfo.cy, 0).project(camera);
    return { x: (c.x * 0.5 + 0.5) * state.width, y: (-c.y * 0.5 + 0.5) * state.height };
  }

  return {
    renderer,
    scene,
    camera,
    state,
    uIntro,
    frame,
    resize,
    moonScreen,
    ringScreen,
    compile: () => renderer.compile(scene, camera),
    setGyro(x, y) { state.gyro = { x, y }; },
    dispose() {
      window.removeEventListener('pointermove', pm);
      window.removeEventListener('resize', resize);
      smoke.dispose();
      renderer.dispose();
    },
  };
}
