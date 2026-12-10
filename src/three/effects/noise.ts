export function makeRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export const noiseGLSL = `
float sceneNoise(vec2 position) {
  vec2 cell = floor(position);
  vec2 blend = smoothstep(vec2(0.0), vec2(1.0), fract(position));
  vec4 angles = vec4(dot(cell, vec2(127.1, 311.7))) + vec4(0.0, 127.1, 311.7, 438.8);
  vec4 values = fract(sin(angles) * 43758.5453);
  return mix(mix(values.x, values.y, blend.x), mix(values.z, values.w, blend.x), blend.y);
}
`;
