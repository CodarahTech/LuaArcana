import { expect, test, vi } from 'vitest';
import type { SectionAdapter } from './sectionRegistry';
import { fixture } from './sectionScrollTestFixture';

function choreographyFixture() {
  const view = fixture();
  let frame = 0;
  let elapsed = 1000;
  const frames = new Map<number, FrameRequestCallback>();
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.set(++frame, callback);
    return frame;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => { frames.delete(id); });
  const timeline = { pause: vi.fn().mockReturnThis(), progress: vi.fn(), kill: vi.fn() };
  const exit = vi.fn<NonNullable<SectionAdapter['createExitTimeline']>>(() => ({
    scrollStart: 1 / 3,
    timeline: timeline as unknown as NonNullable<ReturnType<NonNullable<SectionAdapter['createExitTimeline']>>>['timeline'],
  }));
  view.controller.register({ id: 'short', createExitTimeline: exit });
  const release = vi.fn();
  const scroll = vi.fn((top: number, _instant: boolean, complete?: () => void) => { view.scroll(top); complete?.(); });
  view.controller.setDriver({ lock: () => release, scroll, cancel: vi.fn() });
  return {
    ...view, timeline, release, scrollDriver: scroll,
    paint(ms: number) {
      view.advance(ms);
      elapsed += ms;
      const queued = [...frames.values()];
      frames.clear();
      for (const callback of queued) {
        callback(elapsed);
      }
    },
  };
}

test('a coreografia compartilha relógio, segura a página por 500 ms e espelha a volta', () => {
  const view = choreographyFixture();
  view.key('PageDown');
  view.paint(500);
  expect(window.scrollY).toBe(0);
  expect(view.timeline.progress).toHaveBeenLastCalledWith(1 / 3, false);
  expect(view.key('Home')).toBe(true);
  expect(view.key('Tab')).toBe(true);
  expect(document.activeElement).toBe(document.body);
  view.paint(1000);
  expect(window.scrollY).toBeCloseTo(500);
  expect(view.release).toHaveBeenCalledTimes(1);
  view.key('PageUp');
  view.paint(1000);
  expect(window.scrollY).toBeCloseTo(0);
  expect(view.timeline.progress).toHaveBeenLastCalledWith(1 - 2 / 3, false);
  view.paint(500);
  expect(view.release).toHaveBeenCalledTimes(2);
  expect(location.hash).toBe('#short');
});

test('link explícito cancela a coreografia, libera o driver e salta ao novo destino', () => {
  const view = choreographyFixture();
  view.key('PageDown');
  view.paint(800);
  expect(window.scrollY).toBeGreaterThan(0);
  view.controller.navigate('#last');
  expect(view.release).toHaveBeenCalledTimes(1);
  expect(view.scrollDriver).toHaveBeenLastCalledWith(1800, true, expect.any(Function), expect.any(Function));
  view.paint(1500);
  expect(window.scrollY).toBe(1800);
  expect(location.hash).toBe('#last');
});

test('re-aims a choreographed travel on a two-pixel shift without restarting its clock', () => {
  const view = choreographyFixture();
  view.key('PageDown');
  view.paint(700);
  const position = window.scrollY;
  view.shiftTall(2);
  view.paint(100);
  expect(window.scrollY).toBeGreaterThan(position);
  expect(view.controller.getSnapshot().targetId).toBe('tall');
  expect(view.release).not.toHaveBeenCalled();
  view.paint(700);
  expect(window.scrollY).toBeCloseTo(502);
  expect(location.hash).toBe('#tall');
  expect(view.release).toHaveBeenCalledTimes(1);
});

test('preserves the ordinary driver run and settles on the updated target before arrival', () => {
  const view = choreographyFixture();
  let finish: (() => void) | undefined;
  const cancel = vi.fn();
  const scroll = vi.fn((top: number, instant: boolean, done?: () => void) => {
    if (instant) {
      view.scroll(top);
    } else {
      finish = () => { view.scroll(top); done?.(); };
    }
  });
  view.controller.setDriver({ scroll, cancel });
  view.scroll(1800);
  view.controller.navigate('#tall');
  view.shiftTall(1);
  view.paint(16);
  expect(cancel).not.toHaveBeenCalled();
  expect(scroll).toHaveBeenCalledTimes(1);
  finish?.();
  expect(scroll).toHaveBeenLastCalledWith(501, true);
  expect(window.scrollY).toBe(501);
  expect(location.hash).toBe('#tall');
});

test('falha ao pintar a timeline libera o driver e deixa o controlador utilizável', () => {
  const view = choreographyFixture();
  view.key('PageDown');
  view.timeline.progress.mockImplementationOnce(() => { throw new Error('falha ao pintar'); });
  expect(() => view.paint(500)).toThrow('falha ao pintar');
  expect(view.release).toHaveBeenCalledTimes(1);
  expect(view.timeline.kill).toHaveBeenCalledTimes(1);
  expect(view.controller.getSnapshot().state).toBe('idle');
  expect(view.controller.navigate('#last')).toBe(true);
});

test('movimento reduzido assenta o par coreografado sem adquirir o bloqueio', () => {
  const view = choreographyFixture();
  view.reduce(true);
  view.controller.navigate('#tall');
  expect(window.scrollY).toBe(500);
  expect(view.timeline.progress).not.toHaveBeenCalled();
  expect(view.release).not.toHaveBeenCalled();
});

test('entrega fração de leitura inicial antes de publicar o destino', () => {
  const view = fixture();
  const reading = vi.fn<NonNullable<SectionAdapter['onReadingProgress']>>();
  const preparedAt: number[] = [];
  reading.mockImplementation(() => preparedAt.push(window.scrollY));
  view.controller.register({ id: 'tall', onReadingProgress: reading });
  view.scroll(850);
  expect(reading).toHaveBeenLastCalledWith(0.5);
  view.controller.navigate('#last');
  view.controller.navigate('#tall');
  expect(reading).toHaveBeenLastCalledWith(0);
  expect(preparedAt.at(-1)).toBe(1800);
  expect(window.scrollY).toBe(500);
});
