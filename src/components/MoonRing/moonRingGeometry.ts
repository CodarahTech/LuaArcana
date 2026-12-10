import { getRingGeometry, pointsToPath } from '../../sections/Loader/moonRingGeometry';

const geometry = getRingGeometry();

export const ringStrokes = geometry.strokes.map(({ pts, w, moon }) => ({
  path: pointsToPath(pts),
  width: w,
  moon,
}));

export const ringSpikes = geometry.spikes.map(({ pts }) => pointsToPath(pts) + 'Z');
export const ringDots = geometry.dots;
