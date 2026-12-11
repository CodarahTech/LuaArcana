import { expect, test } from 'vitest';
import { createWheelIntent, swipeDirection } from './sectionIntent';

test('respeita rodas de alta resolução, cauda do trackpad e inversão deliberada', () => {
  const wheel = createWheelIntent();
  expect(wheel.sample(40, true, 0, true)).toBe(0);
  expect(wheel.sample(40, true, 20, true)).toBe(0);
  expect(wheel.sample(40, true, 40, true)).toBe(1);
  wheel.settle(1, 100);
  for (const now of [140, 210, 280, 350, 420]) {
    expect(wheel.suppresses(1, now)).toBe(true);
    expect(wheel.sample(38, true, now, true)).toBe(0);
  }
  expect(wheel.sample(-60, true, 440, true)).toBe(0);
  expect(wheel.sample(-60, true, 465, true)).toBe(-1);
  expect(wheel.sample(120, false, 580, true)).toBe(1);
  wheel.clear();
  expect(wheel.sample(60, false, 700, true)).toBe(0);
  expect(wheel.sample(60, false, 801, true)).toBe(0);
});

test('exige distância, velocidade recente e eixo vertical no swipe', () => {
  const start = { x: 150, y: 250, time: 0 };
  expect(swipeDirection(start, { x: 150, y: 225, time: 100 }, { x: 151, y: 190, time: 160 })).toBe(1);
  expect(swipeDirection(start, start, { x: 150, y: 330, time: 70 })).toBe(-1);
  expect(swipeDirection(start, start, { x: 150, y: 210, time: 40 })).toBe(0);
  expect(swipeDirection(start, { x: 150, y: 191, time: 90 }, { x: 150, y: 190, time: 160 })).toBe(0);
  expect(swipeDirection(start, start, { x: 210, y: 190, time: 60 })).toBe(0);
});
