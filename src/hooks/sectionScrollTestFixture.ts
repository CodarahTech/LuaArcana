import { afterEach, vi } from 'vitest';
import { createSectionScroll } from './sectionScroll';
import type { SectionAdapter } from './sectionRegistry';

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

export function fixture(hash = '') {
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
    shiftTall(delta: number) {
      tops[1] = 500 + delta;
      window.dispatchEvent(new Event('resize'));
    },
    reduce(matches: boolean) {
      motion.matches = matches;
      for (const listener of listeners) {
        listener();
      }
    },
    scroll(top: number) { window.scrollTo({ top }); },
    wheel(deltaY: number, deltaMode = 1, target: EventTarget = document.body) {
      const event = new WheelEvent('wheel', { deltaY, deltaMode, bubbles: true, cancelable: true });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    },
    key(key: string, options: KeyboardEventInit = {}, target: EventTarget = document.body) {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
      target.dispatchEvent(event);
      return event.defaultPrevented;
    },
  };
}

export function steps(view: ReturnType<typeof fixture>, id: string) {
  const onProgress = vi.fn<NonNullable<SectionAdapter['onProgress']>>();
  view.controller.register({ id, progress: { kind: 'steps', ids: ['one', 'two', 'three'] }, onProgress });
  return onProgress;
}
