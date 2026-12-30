import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as audioModule from '../../app/audio';
import * as qualityModule from '../../app/quality';
import { cartas } from '../../data/cartas.ts';
import { catalogo } from '../../data/catalogo.js';
import * as sectionAdapterModule from '../../hooks/useSectionAdapter';
import { Tarot } from './Tarot';
import { buildCardWhatsAppUrl, resolveCardIncense } from './tarotData';
import { resolveRevealTarget, type DrawAnimationOptions } from './tarotLayout';
import * as tarotMotionModule from './tarotMotion';
import { resolveFlatRevealTarget } from './tarotSelection';

function stubMatchMedia(reduced: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => {
    let matches = false;
    if (query.includes('prefers-reduced-motion')) {
      matches = reduced;
    }
    return {
      matches,
      media: query,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
      dispatchEvent: () => false,
    };
  });
  Object.defineProperty(Image.prototype, 'decode', {
    configurable: true,
    value: vi.fn().mockResolvedValue(undefined),
  });
}

function mockSectionAdapter() {
  const saved = new Map<string, unknown>();
  const adapterResult = {
    controller: {
      store: {
        read: (key: string) => saved.get(key) as never,
        save: (key: string, value: unknown) => {
          saved.set(key, value);
        },
      } as never,
    },
    mounted: true,
    visible: true,
  };
  return vi.spyOn(sectionAdapterModule, 'useSectionAdapter').mockReturnValue(adapterResult);
}

afterEach(() => {
  gsap.globalTimeline.clear();
  gsap.globalTimeline.timeScale(1);
  cleanup();
  sessionStorage.clear();
  Reflect.deleteProperty(Image.prototype, 'decode');
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('Tarot', () => {
  it('mapeia todas as 78 cartas para SKUs reais do catálogo', () => {
    const slugs = new Set(catalogo.map((item) => item.slug));
    for (const carta of cartas) {
      const produto = resolveCardIncense(carta.incenso);
      expect(slugs.has(produto.slug)).toBe(true);
      expect(produto.categoria).toBe('incenso');
      const url = buildCardWhatsAppUrl(carta, produto);
      expect(url).toContain('https://wa.me/556892627164?text=');
      expect(decodeURIComponent(url)).toContain(carta.nome);
      expect(decodeURIComponent(url)).toContain(produto.nome);
    }
  });

  it('sugere só incensos, mesmo quando o slug é de outra categoria do catálogo', () => {
    const outros = catalogo.filter((item) => item.categoria !== 'incenso');
    expect(outros.length).toBeGreaterThan(0);
    for (const item of outros) {
      expect(resolveCardIncense(item.slug).categoria).toBe('incenso');
    }
    expect(resolveCardIncense('palo-santo').slug).toBe('palo-santo');
  });

  it('executa sorteio, revelação com sino e nova tiragem (draw -> reveal -> redraw)', async () => {
    stubMatchMedia(false);
    gsap.globalTimeline.timeScale(200);

    const chimeSpy = vi.fn();
    vi.spyOn(audioModule, 'getAmbient').mockReturnValue({
      playing: true,
      hasLicensedSource: false,
      play: vi.fn().mockResolvedValue(undefined),
      pause: vi.fn(),
      chime: chimeSpy,
      dispose: vi.fn(),
    });

    const { container } = render(<Tarot />);
    expect(container.querySelector('#tarot')).not.toBeNull();
    expect(screen.queryByText(/Tarot Lua Arcana/i)).toBeNull();
    expect(screen.getByRole('heading', { level: 2 }).textContent).toContain('O que a lua');

    const floatingCards = container.querySelectorAll('[data-tarot-card]');
    expect(floatingCards).toHaveLength(11);
    expect(container.querySelectorAll('[data-tarot-front]')).toHaveLength(0);

    const drawButton = screen.getByRole('button', { name: /Tirar minha carta/i });
    fireEvent.click(drawButton);

    expect(chimeSpy).toHaveBeenCalledWith(220);

    const firstHeading = await waitFor(
      () => {
        const heading = screen.getByRole('heading', { level: 3 });
        expect(heading.textContent).toBeTruthy();
        return heading;
      },
      { timeout: 4000 },
    );
    const firstName = firstHeading.textContent;
    expect(container.querySelectorAll('[data-tarot-front]')).toHaveLength(1);
    const firstCard = cartas.find((item) => item.nome === firstName);
    expect(firstCard).toBeDefined();
    expect(screen.getByText(firstCard?.mensagem ?? '')).toBeTruthy();

    const firstProduct = resolveCardIncense(firstCard?.incenso ?? '');
    expect(screen.getByText(firstProduct.nome)).toBeTruthy();
    const ctaLink = screen.queryByRole('link', { name: /Quero esse ritual/i });
    if (firstProduct.emEstoque === false) {
      expect(ctaLink).toBeNull();
      expect(screen.getByText('Fora de estoque')).toBeTruthy();
    } else {
      expect(ctaLink?.getAttribute('href')).toContain(encodeURIComponent(firstProduct.nome));
    }

    const againButton = await waitFor(
      () => {
        const btn = screen.getByRole('button', { name: /Tirar outra/i }) as HTMLButtonElement;
        expect(btn.disabled).toBe(false);
        return btn;
      },
      { timeout: 4000 },
    );

    fireEvent.click(againButton);
    expect(chimeSpy).toHaveBeenCalledTimes(2);

    const secondHeading = await waitFor(
      () => {
        const btn = screen.getByRole('button', { name: /Tirar outra/i }) as HTMLButtonElement;
        expect(btn.disabled).toBe(false);
        const heading = screen.getByRole('heading', { level: 3 });
        expect(heading.textContent).not.toBe(firstName);
        return heading;
      },
      { timeout: 4000 },
    );
    const secondCard = cartas.find((item) => item.nome === secondHeading.textContent);
    expect(secondCard).toBeDefined();
  });

  it('funciona com teclado/clique na carta e usa fallback DOM em prefers-reduced-motion', async () => {
    stubMatchMedia(true);
    gsap.globalTimeline.timeScale(200);

    const { container } = render(<Tarot />);
    const firstSlot = screen.getByRole('button', { name: /^Tirar carta 1$/i });
    expect(container.querySelectorAll('[data-tarot-front]')).toHaveLength(0);

    fireEvent.click(firstSlot);

    const heading = await waitFor(
      () => {
        const h3 = screen.getByRole('heading', { level: 3 });
        expect(h3.textContent).toBeTruthy();
        return h3;
      },
      { timeout: 3000 },
    );
    expect(cartas.some((item) => item.nome === heading.textContent)).toBe(true);
    expect(container.querySelectorAll('[data-tarot-front]')).toHaveLength(1);
  });

  it('monta e desmonta em StrictMode sem erros', () => {
    stubMatchMedia(false);
    const view = render(
      <StrictMode>
        <Tarot />
      </StrictMode>,
    );
    expect(view.container.querySelectorAll('[data-tarot-card]')).toHaveLength(11);
    view.unmount();
  });

  it('não cancela o sorteio quando prefers-reduced-motion muda durante a tiragem', async () => {
    mockSectionAdapter();

    let reduced = false;
    const listeners = new Set<() => void>();
    vi.stubGlobal('matchMedia', (query: string) => ({
      get matches() {
        if (query.includes('prefers-reduced-motion')) {
          return reduced;
        }
        return false;
      },
      media: query,
      addEventListener: (_: string, cb: () => void) => listeners.add(cb),
      removeEventListener: (_: string, cb: () => void) => listeners.delete(cb),
      addListener: () => {},
      removeListener: () => {},
      dispatchEvent: () => false,
    }));
    Object.defineProperty(Image.prototype, 'decode', {
      configurable: true,
      value: vi.fn().mockResolvedValue(undefined),
    });

    let pending: DrawAnimationOptions | undefined;
    const destroySpy = vi.fn();
    vi.spyOn(tarotMotionModule, 'createTarotMotion').mockImplementation(() => ({
      draw(options) {
        pending = options;
        return true;
      },
      setQuality() {},
      destroy: destroySpy,
    }));

    render(<Tarot />);
    await act(async () => {});

    const drawButton = screen.getByRole('button', { name: /Tirar minha carta/i });
    drawButton.focus();
    expect(document.activeElement).toBe(drawButton);
    fireEvent.click(drawButton);

    expect(pending).toBeDefined();
    const face = await pending!.prepareFace();
    expect(face).not.toBeNull();

    const destroysBefore = destroySpy.mock.calls.length;
    act(() => {
      reduced = true;
      listeners.forEach((cb) => cb());
    });
    expect(destroySpy).toHaveBeenCalledTimes(destroysBefore);

    await act(async () => {
      pending!.onResult();
    });
    await act(async () => {
      pending!.onComplete();
    });

    const heading = await waitFor(() => {
      const h3 = screen.getByRole('heading', { level: 3 });
      expect(h3.textContent).toBeTruthy();
      return h3;
    });
    await waitFor(() => {
      const again = screen.getByRole('button', { name: /Tirar outra/i }) as HTMLButtonElement;
      expect(again.disabled).toBe(false);
      expect(document.activeElement).toBe(heading);
    });
  });

  it('mantém a mesma posição e escala projetadas da carta final em alto, baixo e na restauração', async () => {
    mockSectionAdapter();

    stubMatchMedia(false);
    gsap.globalTimeline.timeScale(200);
    const qualitySpy = vi.spyOn(qualityModule, 'useQuality').mockReturnValue('baixo');

    const alto = resolveRevealTarget(false);
    const depthScale = 1400 / (1400 - alto.z);
    const flat = resolveFlatRevealTarget();
    expect(flat.z).toBe(0);
    expect(flat.x).toBeCloseTo(alto.x * depthScale, 5);
    expect(flat.y).toBeCloseTo(alto.y * depthScale, 5);
    expect(flat.scale).toBeCloseTo(alto.scale * depthScale, 5);

    const first = render(<Tarot />);
    fireEvent.click(screen.getByRole('button', { name: /Tirar minha carta/i }));

    await waitFor(
      () => {
        const again = screen.getByRole('button', { name: /Tirar outra/i }) as HTMLButtonElement;
        expect(again.disabled).toBe(false);
      },
      { timeout: 4000 },
    );

    const revealedCard = [...first.container.querySelectorAll<HTMLElement>('[data-tarot-card]')].find(
      (el) => Number(gsap.getProperty(el, 'opacity')) === 1,
    );
    expect(revealedCard).toBeDefined();
    expect(Number(gsap.getProperty(revealedCard!, 'z'))).toBe(0);
    expect(Number(gsap.getProperty(revealedCard!, 'x'))).toBeCloseTo(flat.x, 4);
    expect(Number(gsap.getProperty(revealedCard!, 'y'))).toBeCloseTo(flat.y, 4);
    expect(Number(gsap.getProperty(revealedCard!, 'scale'))).toBeCloseTo(flat.scale, 4);
    first.unmount();

    // Restore in baixo must keep the same flat projected target (not OS reduced-only target).
    const restoredBaixo = render(<Tarot />);
    await waitFor(() => {
      const card = restoredBaixo.container.querySelector<HTMLElement>('[data-tarot-card]')!;
      expect(Number(gsap.getProperty(card, 'z'))).toBe(0);
      expect(Number(gsap.getProperty(card, 'x'))).toBeCloseTo(flat.x, 4);
      expect(Number(gsap.getProperty(card, 'scale'))).toBeCloseTo(flat.scale, 4);
    });
    restoredBaixo.unmount();

    // Restore in alto uses the 3D target whose projection matches flat.
    qualitySpy.mockReturnValue('alto');
    const restoredAlto = render(<Tarot />);
    await waitFor(() => {
      const card = restoredAlto.container.querySelector<HTMLElement>('[data-tarot-card]')!;
      expect(Number(gsap.getProperty(card, 'z'))).toBe(alto.z);
      expect(Number(gsap.getProperty(card, 'x'))).toBeCloseTo(alto.x, 4);
      expect(Number(gsap.getProperty(card, 'scale'))).toBeCloseTo(alto.scale, 4);
    });
  });
});
