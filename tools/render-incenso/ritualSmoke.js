import { Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { noiseGLSL } from '../effects/noise';

const vertex = `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

const fragment = `
varying vec2 vUv;
uniform float uTime;
uniform float uOpacity;
uniform float uDetail;
${noiseGLSL}

void main() {
  float y = max(0.0, (vUv.y - .086) / .914);
  float rise = y * 4.6 - uTime * 0.56;
  float bend = (
    0.145 * sin(rise * 1.65) + 0.12 * (sceneNoise(vec2(rise, uTime * .23)) - .5)
  ) * smoothstep(0.0, 0.5, y);
  float width = .036 + .16 * y;
  float lane = (vUv.x - .5 - bend) / width;
  float body = exp(-lane * lane * 1.9);
  if (uDetail > .5) {
    float curl = (lane + .56 * sin(rise * 3.9)) * 1.65;
    body = body * .78 + exp(-curl * curl) * .25;
  }
  float wisps = .47 + .53 * sceneNoise(vec2(vUv.x * 10.0, rise * 3.5));
  float envelope = smoothstep(0.0, .06, y) * (1.0 - smoothstep(.31, 1.0, y));
  float smoke = body * wisps * envelope * .59;
  vec2 ember = (vUv - vec2(.5, .086)) * vec2(18., 25.);
  float glow = exp(-dot(ember, ember) * 3.2) * .34;
  vec3 color = mix(vec3(.75, .79, .86), vec3(1., .37, .12), glow / max(.001, glow + smoke));
  gl_FragColor = vec4(color, (smoke + glow) * uOpacity);
}
`;

export function makeSmoke(full) {
  const geometry = new PlaneGeometry(0.3, 0.39);
  geometry.translate(0, 0.1615, 0);
  const material = new ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: fragment,
    uniforms: {
      uTime: { value: 0 },
      uOpacity: { value: 0 },
      uDetail: { value: Number(full) },
    },
    transparent: true,
    depthWrite: false,
    toneMapped: false,
  });
  const plume = new Mesh(geometry, material);
  plume.renderOrder = 4;
  return plume;
}
