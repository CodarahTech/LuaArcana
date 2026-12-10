import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, expect, test, vi } from 'vitest';
import * as audioModule from '../../app/audio';
import { Loader } from './Loader';
import { startIntroTimeline } from './loaderMotion';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  window.history.replaceState({}, '', '/');
});

test('pula o Loader quando ?direto está na URL', () => {
  window.history.replaceState({}, '', '/?direto');
  const { container } = render(<Loader />);
  expect(container.querySelector('#loader')).toBeNull();
});

test('exibe opt-in de áudio no Loader e aciona play apenas ao escolher entrar com som', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));

  const playSpy = vi.fn().mockResolvedValue(undefined);
  vi.spyOn(audioModule, 'getAmbient').mockReturnValue({
    playing: false,
    hasLicensedSource: false,
    play: playSpy,
    pause: vi.fn(),
    chime: vi.fn(),
    dispose: vi.fn(),
  });

  render(<Loader />);

  const soundButton = await waitFor(
    () => {
      const btn = screen.getByRole('button', { name: /Entrar com som/i }) as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
      return btn;
    },
    { timeout: 3000 },
  );
  const silentButton = screen.getByRole('button', {
    name: /Entrar em silêncio/i,
  }) as HTMLButtonElement;
  expect(silentButton.disabled).toBe(false);

  fireEvent.click(soundButton);
  expect(playSpy).toHaveBeenCalledTimes(1);

  const toggle = await waitFor(() => screen.getByRole('button', { name: 'Ativar som ambiente' }));
  expect(toggle.getAttribute('aria-pressed')).toBe('true');
  expect(screen.queryByRole('button', { name: /Entrar em silêncio/i })).toBeNull();
});

test('colapsa para o botão de som ao sair do Hero sem escolher', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
  }));

  let ioCallback: IntersectionObserverCallback | undefined;
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(cb: IntersectionObserverCallback) {
        ioCallback = cb;
      }
      observe() {}
      disconnect() {}
    },
  );

  const hero = document.createElement('section');
  hero.id = 'hero';
  document.body.appendChild(hero);

  try {
    render(<Loader />);
    expect(screen.getByRole('button', { name: /Entrar com som/i })).toBeTruthy();

    ioCallback?.(
      [
        {
          isIntersecting: false,
          boundingClientRect: { bottom: -10 } as DOMRectReadOnly,
        } as IntersectionObserverEntry,
      ],
      {} as IntersectionObserver,
    );

    const toggle = await waitFor(() => screen.getByRole('button', { name: 'Ativar som ambiente' }));
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
    expect(screen.queryByRole('button', { name: /Entrar com som/i })).toBeNull();
  } finally {
    hero.remove();
  }
});

test('entra em silêncio sem acionar áudio quando o usuário escolhe silêncio', async () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));

  const playSpy = vi.fn().mockResolvedValue(undefined);
  vi.spyOn(audioModule, 'getAmbient').mockReturnValue({
    playing: false,
    hasLicensedSource: false,
    play: playSpy,
    pause: vi.fn(),
    chime: vi.fn(),
    dispose: vi.fn(),
  });

  render(<Loader />);

  const silentButton = await waitFor(
    () => {
      const btn = screen.getByRole('button', {
        name: /Entrar em silêncio/i,
      }) as HTMLButtonElement;
      expect(btn.disabled).toBe(false);
      return btn;
    },
    { timeout: 3000 },
  );

  fireEvent.click(silentButton);
  expect(playSpy).not.toHaveBeenCalled();
});

test('cancela tweens assíncronos e onReady quando desmonta com fonts pendente', async () => {
  vi.useFakeTimers();
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');
  try {
    let resolveFonts: (() => void) | undefined;
    const pendingFonts = new Promise<void>((resolve) => {
      resolveFonts = resolve;
    });
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { ready: pendingFonts },
    });

    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));

    const root = document.createElement('div');
    root.innerHTML =
      '<div data-loader-ring><svg><path class="ring-stroke" /><circle class="ring-dot" /></svg></div>';
    document.body.appendChild(root);

    const onReady = vi.fn();
    const stop = startIntroTimeline(root, onReady);

    vi.advanceTimersByTime(1500);
    stop();
    const tweenCountAfterUnmount = gsap.globalTimeline.getChildren(true, true, false).length;

    resolveFonts?.();
    await Promise.resolve();
    await Promise.resolve();
    vi.advanceTimersByTime(2000);

    expect(onReady).not.toHaveBeenCalled();
    expect(gsap.globalTimeline.getChildren(true, true, false).length).toBe(
      tweenCountAfterUnmount,
    );
    root.remove();
  } finally {
    if (originalFonts) {
      Object.defineProperty(document, 'fonts', originalFonts);
    } else {
      Reflect.deleteProperty(document, 'fonts');
    }
    vi.useRealTimers();
  }
});
