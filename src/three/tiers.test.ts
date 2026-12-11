import { expect, test } from 'vitest';
import { frameTier, initialTier } from './tiers';

test('3D fallback precedes overrides and defaults to moderate with missing signals', () => {
  expect(initialTier({ reducedMotion: true, override: 'alto' })).toBe('estatico');
  expect(initialTier({ reducedMotion: false, memory: 2 })).toBe('moderado');
  expect(initialTier({ reducedMotion: false, saveData: true })).toBe('estatico');
  expect(initialTier({ reducedMotion: false })).toBe('moderado');
});

test('3D adapts only after the required visible frame windows', () => {
  expect(frameTier('alto', Array(119).fill(36), true)).toBe('alto');
  expect(frameTier('alto', Array(120).fill(36), true)).toBe('moderado');
  expect(frameTier('moderado', Array(74).fill(40), true)).toBe('moderado');
  expect(frameTier('moderado', Array(75).fill(40), true)).toBe('moderado');
  expect(frameTier('moderado', Array(300).fill(17), false)).toBe('moderado');
  expect(frameTier('moderado', Array(300).fill(17), true)).toBe('alto');
});
