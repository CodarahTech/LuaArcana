import { expect, test } from 'vitest';
import { initialTier } from './tiers';

test('3D fallback respects reduced motion and defaults to full quality', () => {
  expect(initialTier({ reducedMotion: true, override: 'alto' })).toBe('estatico');
  expect(initialTier({ reducedMotion: false, override: 'moderado' })).toBe('moderado');
  expect(initialTier({ reducedMotion: false })).toBe('alto');
});
