import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, describe, expect, it, vi } from 'vitest';
import * as audioModule from '../../app/audio';
import { cartas } from '../../data/cartas.ts';
import { catalogo } from '../../data/catalogo.js';
import { Tarot } from './Tarot';
import { buildCardWhatsAppUrl, resolveCardIncense } from './tarotData';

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

afterEach(() => {
  gsap.globalTimeline.timeScale(1);
  cleanup();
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
      const url = buildCardWhatsAppUrl(carta, produto);
      expect(url).toContain('https://wa.me/556892627164?text=');
      expect(decodeURIComponent(url)).toContain(carta.nome);
      expect(decodeURIComponent(url)).toContain(produto.nome);
    }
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
    const ctaLink = screen.getByRole('link', { name: /Quero esse ritual/i });
    expect(ctaLink.getAttribute('href')).toContain(encodeURIComponent(firstProduct.nome));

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
});
