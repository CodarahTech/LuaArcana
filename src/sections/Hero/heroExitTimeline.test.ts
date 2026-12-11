import { afterEach, expect, test, vi } from 'vitest';
import { createHeroExitTimeline, type HeroExitPose } from './heroExitTimeline';

afterEach(() => vi.unstubAllGlobals());

const forward = { fromId: 'hero', toId: 'manifesto', direction: 1 } as const;
const backward = { fromId: 'manifesto', toId: 'hero', direction: -1 } as const;

test('seeks the same descent and content fade in both directions', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  const render = vi.fn<(pose: HeroExitPose) => void>();
  const forwardExit = createHeroExitTimeline(forward, render)!;
  const reverseExit = createHeroExitTimeline(backward, render)!;
  try {
    expect(forwardExit.scrollStart).toBe(1 / 3);
    expect(forwardExit.timeline.paused()).toBe(true);
    expect(forwardExit.timeline.duration()).toBe(1.5);
    forwardExit.timeline.time(0.2, false);
    expect(render.mock.lastCall?.[0].contentOpacity).toBe(1);
    forwardExit.timeline.time(0.25, false);
    expect(render.mock.lastCall?.[0].drop).toBeCloseTo(0.0625);
    forwardExit.timeline.time(0.5, false);
    const midpoint = render.mock.lastCall?.[0];
    expect(midpoint?.drop).toBe(0.5);
    expect(midpoint?.contentOpacity).toBeGreaterThan(0);
    expect(midpoint?.contentOpacity).toBeLessThan(1);
    forwardExit.timeline.time(0.9, false);
    expect(render.mock.lastCall?.[0].contentOpacity).toBe(0);
    forwardExit.timeline.time(1, false);
    expect(render.mock.lastCall?.[0].drop).toBe(1);
    forwardExit.timeline.time(1.5, false);
    expect(render).toHaveBeenLastCalledWith({ progress: 1, drop: 1, contentOpacity: 0 });

    reverseExit.timeline.time(1.5, false);
    reverseExit.timeline.time(0.5, false);
    expect(render).toHaveBeenLastCalledWith(midpoint);
    reverseExit.timeline.time(0, false);
    expect(render).toHaveBeenLastCalledWith({ progress: 0, drop: 0, contentOpacity: 1 });
  } finally {
    forwardExit.timeline.kill();
    reverseExit.timeline.kill();
  }
});

test('leaves other destinations and reduced motion on the existing navigation path', () => {
  const render = vi.fn();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  expect(createHeroExitTimeline({ ...forward, toId: 'rituais' }, render)).toBeUndefined();
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  expect(createHeroExitTimeline(forward, render)).toBeUndefined();
  expect(createHeroExitTimeline(backward, render)).toBeUndefined();
  expect(render).not.toHaveBeenCalled();
});
