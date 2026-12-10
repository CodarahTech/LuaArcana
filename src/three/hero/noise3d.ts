export function makeRandom3D(seed: number): () => number {
  let state = seed >>> 0;
  if (state === 0) {
    state = 1;
  }
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const GRAD3 = new Float32Array([
  1, 1, 0, -1, 1, 0, 1, -1, 0, -1, -1, 0, 1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, -1, 0, 1, 1, 0, -1, 1,
  0, 1, -1, 0, -1, -1,
]);

function selectSimplexOffsets(x0: number, y0: number, z0: number) {
  if (x0 >= y0) {
    if (y0 >= z0) {
      return [1, 0, 0, 1, 1, 0] as const;
    }
    if (x0 >= z0) {
      return [1, 0, 0, 1, 0, 1] as const;
    }
    return [0, 0, 1, 1, 0, 1] as const;
  }
  if (y0 < z0) {
    return [0, 0, 1, 0, 1, 1] as const;
  }
  if (x0 < z0) {
    return [0, 1, 0, 0, 1, 1] as const;
  }
  return [0, 1, 0, 1, 1, 0] as const;
}

function cornerContrib(gi: number, x: number, y: number, z: number): number {
  let t = 0.6 - x * x - y * y - z * z;
  if (t <= 0) {
    return 0;
  }
  t *= t;
  const gx = GRAD3[gi] ?? 0;
  const gy = GRAD3[gi + 1] ?? 0;
  const gz = GRAD3[gi + 2] ?? 0;
  return t * t * (gx * x + gy * y + gz * z);
}

export function createNoise3D(seed = 1337): (x: number, y: number, z: number) => number {
  const rand = makeRandom3D(seed);
  const p = new Uint8Array(256);
  for (let i = 0; i < 256; i += 1) {
    p[i] = i;
  }
  for (let i = 255; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = p[i] ?? 0;
    p[i] = p[j] ?? 0;
    p[j] = tmp;
  }
  const perm = new Uint8Array(512);
  const pm = new Uint8Array(512);
  for (let i = 0; i < 512; i += 1) {
    const val = p[i & 255] ?? 0;
    perm[i] = val;
    pm[i] = (val % 12) * 3;
  }
  const f3 = 1 / 3;
  const g3 = 1 / 6;

  return (x: number, y: number, z: number) => {
    const skew = (x + y + z) * f3;
    const i = Math.floor(x + skew);
    const j = Math.floor(y + skew);
    const k = Math.floor(z + skew);
    const unskew = (i + j + k) * g3;
    const x0 = x - (i - unskew);
    const y0 = y - (j - unskew);
    const z0 = z - (k - unskew);
    const [i1, j1, k1, i2, j2, k2] = selectSimplexOffsets(x0, y0, z0);
    const ii = i & 255;
    const jj = j & 255;
    const kk = k & 255;
    const p0 = perm[jj + (perm[kk] ?? 0)] ?? 0;
    const p1 = perm[jj + j1 + (perm[kk + k1] ?? 0)] ?? 0;
    const p2 = perm[jj + j2 + (perm[kk + k2] ?? 0)] ?? 0;
    const p3 = perm[jj + 1 + (perm[kk + 1] ?? 0)] ?? 0;

    const n0 = cornerContrib(pm[ii + p0] ?? 0, x0, y0, z0);
    const n1 = cornerContrib(pm[ii + i1 + p1] ?? 0, x0 - i1 + g3, y0 - j1 + g3, z0 - k1 + g3);
    const n2 = cornerContrib(
      pm[ii + i2 + p2] ?? 0,
      x0 - i2 + 2 * g3,
      y0 - j2 + 2 * g3,
      z0 - k2 + 2 * g3,
    );
    const n3 = cornerContrib(pm[ii + 1 + p3] ?? 0, x0 - 0.5, y0 - 0.5, z0 - 0.5);
    return 32 * (n0 + n1 + n2 + n3);
  };
}

export const glslNoise = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);
  const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));
  vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);
  vec3 l=1.0-g;
  vec3 i1=min(g.xyz,l.zxy);
  vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;
  vec3 x2=x0-i2+C.yyy;
  vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;
  vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z);
  vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;
  vec4 y=y_*ns.x+ns.yyyy;
  vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);
  vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;
  vec4 s1=floor(b1)*2.0+1.0;
  vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;
  vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);
  vec3 p1=vec3(a0.zw,h.y);
  vec3 p2=vec3(a1.xy,h.z);
  vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);
  m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}
float fbm(vec3 p){
  float f=0.0,a=0.5;
  for(int i=0;i<5;i++){f+=a*snoise(p);p*=2.03;a*=0.5;}
  return f;
}
`;
