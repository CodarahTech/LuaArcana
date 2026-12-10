import { makeRandom } from './noise';

export function makePuff(seed: number, count: number) {
  const random = makeRandom(seed);
  const points = new Float32Array(count * 3);
  for (let i = 0; i < points.length; i += 3) {
    const angle = random() * Math.PI * 2;
    const distance = Math.sqrt(random()) * 0.1;
    points[i] = Math.cos(angle) * distance;
    points[i + 1] = random() * 0.3;
    points[i + 2] = Math.sin(angle) * distance;
  }
  return points;
}
