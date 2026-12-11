import { waitFor } from '@testing-library/react';
import { expect, test } from 'vitest';
import { sectionScrollConfig as config, SECTION_SCROLL_ENABLED } from './sectionScrollConfig';
import { fixture, steps } from './sectionScrollTestFixture';
import { SECTION_STATE_KEY } from './sectionScrollStore';

test('reverse wheel entry from a tall section hash lands at the last step and absorbs the burst', async () => {
  const view = fixture('#tall');
  const progress = steps(view, 'short');
  await waitFor(() => expect(window.scrollY).toBe(500));
  progress.mockClear();

  for (let notch = 0; notch < 4; notch += 1) {
    expect(view.wheel(-120, 0)).toBe(true);
    view.advance(25);
  }

  expect(location.hash).toBe('#short');
  expect(window.scrollY).toBe(0);
  expect(view.controller.getSnapshot().visibleIds).toContain('short');
  expect(progress.mock.calls.map(([event]) => event.progress.step)).toEqual(['three']);
});

test('clamps the queued upward scroll at the tall entry edge and requires a fresh burst to return', async () => {
  const view = fixture();
  const progress = steps(view, 'short');
  let projected = 0;
  view.controller.setDriver({
    projectedScroll: () => projected,
    scroll(top, _instant, complete) {
      projected = top;
      view.scroll(top);
      complete?.();
    },
    cancel() {},
  });
  expect(view.controller.setProgress('short', { kind: 'steps', step: 'three' })).toBe(true);
  view.advance(config.stepAnimationMs + 1);
  view.wheel(120, 0);
  expect(location.hash).toBe('#tall');
  expect(window.scrollY).toBe(500);
  view.shiftTall(1);
  await waitFor(() => expect(window.scrollY).toBe(501));
  expect(view.wheel(100, 0, document.querySelector('#tall button')!)).toBe(true);
  expect(window.scrollY).toBe(501);
  view.advance(250);
  view.scroll(650);
  projected = 540;
  progress.mockClear();

  expect(view.wheel(-60, 0, document.querySelector('#tall button')!)).toBe(true);
  expect(window.scrollY).toBe(501);
  expect(projected).toBe(501);
  view.advance(25);
  expect(view.wheel(-120, 0)).toBe(true);
  expect(location.hash).toBe('#tall');
  expect(progress).not.toHaveBeenCalled();

  view.advance(250);
  view.wheel(-120, 0);
  expect(location.hash).toBe('#short');
  expect(window.scrollY).toBe(0);
  expect(progress.mock.calls.map(([event]) => event.progress.step)).toEqual(['three']);
});

test('arma a curta, retorna abaixo do limiar e cruza as bordas da alta nos dois sentidos', async () => {
  const view = fixture();
  expect(SECTION_SCROLL_ENABLED).toBe(true);
  expect(view.wheel(2)).toBe(true);
  expect(view.controller.getSnapshot().state).toBe('edge-armed');
  expect(document.querySelector('[data-section-rebound]')).not.toBeNull();
  await waitFor(() => expect(document.querySelector('[data-section-rebound]')).toBeNull());
  expect(location.hash).toBe('');

  view.advance(250);
  view.wheel(3);
  view.advance(30);
  view.wheel(3);
  expect(window.scrollY).toBe(500);
  expect(view.controller.getSnapshot().activeId).toBe('tall');
  expect(view.controller.getSnapshot().mountedIds).toEqual(['short', 'tall', 'last']);
  expect(document.activeElement?.textContent).toBe('Alta');

  view.advance(250);
  view.scroll(800);
  expect(view.wheel(3)).toBe(false);
  view.scroll(1150);
  view.wheel(6);
  expect(window.scrollY).toBe(1200);
  view.advance(20);
  view.wheel(10);
  expect(location.hash).toBe('#tall');
  view.advance(250);
  view.wheel(6);
  expect(location.hash).toBe('#last');
  view.advance(250);
  view.wheel(-6);
  expect(window.scrollY).toBe(1200);
  view.scroll(500);
  view.advance(250);
  view.wheel(-6);
  expect(window.scrollY).toBe(0);
  expect(location.hash).toBe('#short');
});

test('captura um swipe vertical na borda pelo Observer e deixa o toque no interior livre', () => {
  const view = fixture();
  const target = document.querySelector('#short > div')!;
  function touch(type: string, y: number, touching = true) {
    const point: Touch = {
      clientX: 150, clientY: y, pageX: 150, pageY: y, screenX: 150, screenY: y,
      identifier: 1, target, radiusX: 1, radiusY: 1, rotationAngle: 0, force: 1,
    };
    const touches: Touch[] = [];
    if (touching) {
      touches.push(point);
    }
    const event = new TouchEvent(type, { bubbles: true, cancelable: true, touches, changedTouches: [point] });
    target.dispatchEvent(event);
    return event.defaultPrevented;
  }
  touch('touchstart', 300);
  view.advance(20);
  touch('touchmove', 270);
  view.advance(20);
  expect(touch('touchmove', 220)).toBe(true);
  view.advance(10);
  touch('touchend', 220, false);
  expect(location.hash).toBe('#tall');

  view.scroll(800);
  touch('touchstart', 300);
  view.advance(20);
  expect(touch('touchmove', 210)).toBe(false);
  touch('touchend', 210, false);
  expect(location.hash).toBe('#tall');
});

test('teclas navegam na borda, controles e seção sem adaptador ficam nativos', () => {
  const view = fixture();
  expect(view.key('PageDown')).toBe(true);
  expect(location.hash).toBe('#tall');
  expect(view.key(' ', {}, document.querySelector('button')!)).toBe(false);
  view.scroll(800);
  expect(view.key('ArrowDown')).toBe(false);
  view.scroll(1200);
  expect(view.key('Tab')).toBe(false);
  expect(view.key('ArrowDown', { repeat: true })).toBe(true);
  expect(view.key(' ')).toBe(true);
  expect(location.hash).toBe('#last');
  expect(view.key(' ', { shiftKey: true })).toBe(true);
  expect(window.scrollY).toBe(1200);
  expect(view.key('End')).toBe(true);
  expect(location.hash).toBe('#free');
  expect(view.key('PageUp')).toBe(false);
  expect(view.wheel(-12)).toBe(false);
  expect(view.key('Home')).toBe(true);
  expect(location.hash).toBe('#topo');
});

test('a rajada inercial de 60 eventos decrescentes confirma exatamente um passo', () => {
  const view = fixture();
  const progress = steps(view, 'short');
  progress.mockClear();
  for (let index = 0; index < 60; index += 1) {
    view.wheel(65 - index, 0);
    view.advance(16);
  }
  expect(progress.mock.calls.map(([event]) => event.progress.step)).toEqual(['two']);
  expect(location.hash).toBe('');
  view.advance(config.quietMs + 1);
  view.wheel(140, 0);
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({ progress: { kind: 'steps', step: 'three' } }));
  view.wheel(140, 0);
  expect(location.hash).toBe('');
  view.advance(config.stepAnimationMs + config.quietMs);
  view.wheel(140, 0);
  expect(location.hash).toBe('#tall');
});

test('entrada gestual e por teclado ignora o valor salvo e progride nos dois sentidos', () => {
  const view = fixture();
  const progress = steps(view, 'tall');
  sessionStorage.setItem(SECTION_STATE_KEY, JSON.stringify({ steps: { tall: 'two' } }));
  expect(view.controller.setProgress('tall', { kind: 'steps', step: 'two' })).toBe(true);
  view.advance(config.stepAnimationMs + 1);
  view.key('PageDown');
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'one' }, direction: 1, phase: 'prepare',
  }));
  view.key('PageDown');
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'two' }, phase: 'commit',
  }));
  view.advance(config.stepAnimationMs + 1);
  view.controller.navigate('#last');
  view.key('PageUp');
  expect(window.scrollY).toBe(500);
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'three' }, direction: -1, phase: 'prepare',
  }));
  view.scroll(500);
  view.key('PageUp');
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'two' }, phase: 'commit',
  }));
});

test('o palco de toque aceita arrasto lento de 40 px sem consumir gestos diagonais', () => {
  const view = fixture();
  const progress = steps(view, 'short');
  const stage = document.querySelector('#short > div')!;
  stage.setAttribute('data-section-drag', '');
  function touch(type: string, x: number, y: number) {
    const point: Touch = {
      clientX: x, clientY: y, pageX: x, pageY: y, screenX: x, screenY: y,
      identifier: 1, target: stage, radiusX: 1, radiusY: 1, rotationAngle: 0, force: 1,
    };
    const touches = type === 'touchend' && [] || [point];
    const event = new TouchEvent(type, { bubbles: true, cancelable: true, touches, changedTouches: [point] });
    stage.dispatchEvent(event);
    return event.defaultPrevented;
  }
  touch('touchstart', 100, 250);
  view.advance(500);
  expect(touch('touchmove', 140, 210)).toBe(false);
  touch('touchend', 140, 210);
  expect(progress).toHaveBeenCalledTimes(1);
  touch('touchstart', 100, 250);
  view.advance(500);
  expect(touch('touchmove', 100, 210)).toBe(true);
  view.advance(700);
  touch('touchend', 100, 210);
  expect(progress).toHaveBeenCalledTimes(2);
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'two' }, phase: 'commit',
  }));
});
