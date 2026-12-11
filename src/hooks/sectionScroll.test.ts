import { waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { createSectionScroll } from './sectionScroll';
import type { SectionAdapter } from './sectionRegistry';
import { sectionScrollConfig as config, SECTION_SCROLL_ENABLED } from './sectionScrollConfig';
import { SECTION_STATE_KEY } from './sectionScrollStore';

let controller: ReturnType<typeof createSectionScroll> | undefined;

afterEach(() => {
  controller?.dispose();
  controller = undefined;
  window.history.replaceState(null, '', '/');
  document.body.replaceChildren();
  window.sessionStorage.clear();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function fixture(hash = '') {
  history.replaceState(null, '', '/' + hash);
  let y = 0;
  let now = 1000;
  let height = 600;
  const listeners = new Set<() => void>();
  const motion = {
    matches: false,
    addEventListener(_type: string, listener: () => void) { listeners.add(listener); },
    removeEventListener(_type: string, listener: () => void) { listeners.delete(listener); },
  };
  vi.stubGlobal('matchMedia', () => motion);
  vi.stubGlobal('ResizeObserver', class {
    observe() {}
    disconnect() {}
  });
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.spyOn(window, 'scrollY', 'get').mockImplementation(() => y);
  vi.spyOn(window, 'innerHeight', 'get').mockImplementation(() => height);
  vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(2900);
  vi.spyOn(window, 'scrollTo').mockImplementation((options?: ScrollToOptions | number) => {
    if (options && typeof options !== 'number') {
      y = options.top ?? y;
      window.dispatchEvent(new Event('scroll'));
    }
  });
  document.body.innerHTML = '<main id="topo"><section id="short"><div><h2>Curta</h2></div></section>' +
    '<section id="tall"><div><h2>Alta</h2><button>Controle</button><a id="inner">Local</a></div></section>' +
    '<section id="last"><div><h2>Final</h2></div></section><section id="free"><h2>Livre</h2></section></main>';
  const ids = ['short', 'tall', 'last', 'free'];
  const tops = [0, 500, 1800, 2300];
  const sizes = [500, 1300, 500, 600];
  const root = document.querySelector<HTMLElement>('main')!;
  for (const [index, section] of [...root.querySelectorAll('section')].entries()) {
    vi.spyOn(section, 'getBoundingClientRect').mockImplementation(() =>
      new DOMRect(0, (tops[index] ?? 0) - y, 390, sizes[index]));
  }
  const sectionController = createSectionScroll(root);
  controller = sectionController;
  const selection = vi.fn();
  for (const id of ids.slice(0, 3)) {
    sectionController.register({
      id,
      presentation: document.querySelector<HTMLElement>('#' + id + ' > div')!,
      selectAnchor: id === 'tall' && selection || undefined,
    });
  }

  return {
    controller: sectionController,
    selection,
    advance(ms: number) { now += ms; },
    resize(value: number) { height = value; window.dispatchEvent(new Event('resize')); },
    reduce(matches: boolean) {
      motion.matches = matches;
      for (const listener of listeners) {
        listener();
      }
    },
    scroll(top: number) { window.scrollTo({ top }); },
    wheel(deltaY: number, deltaMode = 1) {
      const event = new WheelEvent('wheel', { deltaY, deltaMode, bubbles: true, cancelable: true });
      document.body.dispatchEvent(event);
      return event.defaultPrevented;
    },
    key(key: string, options: KeyboardEventInit = {}, target: EventTarget = document.body) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    },
  };
}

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

test('deep link seleciona conteúdo local e Back/Forward restauram fração e foco', async () => {
  const view = fixture('#inner');
  await waitFor(() => expect(view.selection).toHaveBeenCalledWith('inner'));
  expect(window.scrollY).toBe(500);
  expect(document.activeElement?.textContent).toBe('Alta');
  view.scroll(850);
  expect(view.controller.navigate('#last')).toBe(true);
  expect(location.hash).toBe('#last');
  history.back();
  await waitFor(() => expect(window.scrollY).toBe(850));
  expect(location.hash).toBe('#inner');
  expect(view.selection).toHaveBeenCalledTimes(2);
  history.forward();
  await waitFor(() => expect(window.scrollY).toBe(1800));
  expect(location.hash).toBe('#last');
  expect(document.activeElement?.textContent).toBe('Final');
});

test('resize preserva leitura e movimento reduzido deixa a rolagem livre', async () => {
  const view = fixture();
  view.controller.navigate('#tall');
  view.scroll(850);
  view.resize(800);
  await waitFor(() => expect(window.scrollY).toBe(750));
  expect(location.hash).toBe('#tall');
  view.reduce(true);
  expect(view.wheel(20)).toBe(false);
  expect(view.key('PageDown')).toBe(false);
  expect(document.documentElement.hasAttribute('data-section-scroll-snap')).toBe(false);
  expect(document.querySelector('#tall')?.hasAttribute('data-section-scroll-stop')).toBe(false);
  expect(document.querySelector('#short')?.hasAttribute('data-section-scroll-stop')).toBe(false);
  view.controller.navigate('#short');
  expect(window.scrollY).toBe(0);
  view.reduce(false);
  expect(document.documentElement.hasAttribute('data-section-scroll-snap')).toBe(false);
  view.advance(config.cooldownMs + 10);
  expect(view.key('PageDown')).toBe(true);
  expect(window.scrollY).toBe(500);
});

test('a navigation command supersedes a queued history restoration', async () => {
  const view = fixture();
  let finish: (() => void) | undefined;
  const scroll = vi.fn((top: number, _instant: boolean, complete?: () => void) => {
    finish = () => {
      view.scroll(top);
      complete?.();
    };
  });
  view.controller.setDriver({ scroll, cancel: vi.fn() });
  history.replaceState(null, '', '/#inner');
  window.dispatchEvent(new PopStateEvent('popstate'));
  expect(view.controller.navigate('#last')).toBe(true);
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  expect(scroll).toHaveBeenCalledTimes(1);
  finish?.();
  expect(location.hash).toBe('#last');
});

function steps(view: ReturnType<typeof fixture>, id: string) {
  const onProgress = vi.fn<NonNullable<SectionAdapter['onProgress']>>();
  view.controller.register({ id, progress: { kind: 'steps', ids: ['one', 'two', 'three'] }, onProgress });
  return onProgress;
}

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
  expect(window.scrollY).toBe(1200);
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'three' }, direction: -1, phase: 'prepare',
  }));
  view.scroll(500);
  view.key('PageUp');
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'two' }, phase: 'commit',
  }));
});

test('recarregar ignora progresso salvo e o histórico restaura o passo da entrada', async () => {
  sessionStorage.setItem(SECTION_STATE_KEY, JSON.stringify({ steps: { short: 'three' } }));
  const view = fixture('#short');
  const progress = steps(view, 'short');
  await waitFor(() => expect(progress).toHaveBeenCalledTimes(2));
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({ progress: { kind: 'steps', step: 'one' } }));
  expect(view.controller.setProgress('short', { kind: 'steps', step: 'invalid' })).toBe(false);
  expect(view.controller.setProgress('short', { kind: 'steps', step: 'two' })).toBe(true);
  expect(history.state?.luaArcanaSection).toBeUndefined();
  view.controller.navigate('#last');
  history.back();
  await waitFor(() => expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'two' }, source: 'restore',
  })));
  expect(history.state?.luaArcanaSection.step).toBe('two');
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
