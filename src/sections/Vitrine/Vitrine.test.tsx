import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { catalogo } from '../../data/catalogo.js';
import { Vitrine } from './Vitrine.tsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Vitrine', () => {
  it('vincula as coleções a fragmentos de produtos e preserva os 18 pedidos', () => {
    const { container } = render(<Vitrine />);
    expect(container.querySelector('#produtos')).not.toBeNull();
    expect(container.querySelector('[data-vt-sticky]')).toBeNull();
    expect(container.querySelectorAll('[data-vt-grid]')).toHaveLength(2);
    expect(container.querySelectorAll('article[data-slug]')).toHaveLength(18);
    for (const item of catalogo) {
      const card = container.querySelector(`#vitrine-produto-${item.slug}`);
      expect(card?.querySelector('a[href]')?.getAttribute('href')).toBe(item.whatsappUrl);
    }
    const chip = screen.getByRole('link', { name: 'Incensos Naturais Artesanais · R$ 18,00' });
    expect(chip.getAttribute('href')).toBe('#vitrine-produto-laranja-pimenta');
  });

  it('carrega a foto apenas quando o cartão entra em vista', async () => {
    let handleEntries: IntersectionObserverCallback | undefined;
    class Observer {
      constructor(callback: IntersectionObserverCallback) {
        handleEntries = callback;
      }

      observe() {}
      unobserve() {}
      disconnect() {}
    }
    vi.stubGlobal('IntersectionObserver', Observer);
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));
    const { container } = render(<Vitrine />);
    expect(container.querySelectorAll('picture img[src]')).toHaveLength(0);
    const card = container.querySelector('article');
    if (!card) {
      throw new Error('Cartão do catálogo ausente');
    }
    const rect = card.getBoundingClientRect();
    await act(() => {
      handleEntries?.(
        [
          {
            target: card,
            isIntersecting: true,
            intersectionRatio: 0.5,
            boundingClientRect: rect,
            intersectionRect: rect,
            rootBounds: null,
            time: 0,
          },
        ],
        {} as IntersectionObserver,
      );
    });
    const images = container.querySelectorAll('picture img[src]');
    expect(images).toHaveLength(1);
    expect(images[0]?.getAttribute('loading')).toBe('lazy');
    expect(images[0]?.getAttribute('decoding')).toBe('async');
    expect(images[0]?.getAttribute('width')).toBe('640');
    expect(images[0]?.getAttribute('height')).toBe('853');
    expect(images[0]?.getAttribute('src')).toMatch(/\.webp/);
  });

  it('substitui uma foto que falha e oferece a descrição original', async () => {
    const { container } = render(<Vitrine />);
    const img = await screen.findByAltText(/Incenso Baunilha Black/);
    fireEvent.error(img);
    expect(screen.getByLabelText('Foto indisponível de Baunilha Black')).toBeTruthy();
    const card = container.querySelector('#vitrine-produto-baunilha-black');
    const details = card?.querySelector('details');
    expect(details?.querySelector('summary')?.textContent).toBe('Ler mais');
    expect(details?.textContent).toContain(catalogo[0]?.descricao);
  });

  it('exibe o fallback de erro com acesso ao catálogo geral', () => {
    const first = render(<Vitrine erro />);
    expect(screen.getByRole('alert').textContent).toContain(
      'Não foi possível carregar o catálogo.',
    );
    expect(
      screen.getByRole('link', { name: /Ver catálogo no WhatsApp/i }).getAttribute('href'),
    ).toBe('https://wa.me/c/556892627164');
    first.unmount();
    render(<Vitrine itens={[]} />);
    expect(screen.getByRole('alert').textContent).toContain(
      'Não foi possível carregar o catálogo.',
    );
  });

  it('monta e desmonta em StrictMode', () => {
    const view = render(
      <StrictMode>
        <Vitrine />
      </StrictMode>,
    );
    expect(view.container.querySelectorAll('article[data-slug]')).toHaveLength(18);
    expect(() => view.unmount()).not.toThrow();
  });
});
