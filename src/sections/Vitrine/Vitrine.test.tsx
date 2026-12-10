import { StrictMode } from 'react';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { catalogo } from '../../data/catalogo.js';
import { Vitrine } from './Vitrine.tsx';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('lenis');
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Vitrine', () => {
  it('não navega ao focar produto com Lenis habilitado', () => {
    document.documentElement.classList.add('lenis');
    render(<Vitrine />);
    const button = screen.getByRole('button', { name: /^Ver Baunilha Black/i });
    const anchor = document.querySelector<HTMLAnchorElement>('[class*="anchor-trigger"]');
    expect(anchor).not.toBeNull();
    if (anchor) {
      const click = vi.spyOn(anchor, 'click');
      fireEvent.focus(button);
      expect(click).not.toHaveBeenCalled();
    }
  });
  it('substitui uma foto que falha e expande a descrição original', () => {
    const { container } = render(<Vitrine />);
    const img = container.querySelector('picture img');
    expect(img).not.toBeNull();
    if (img) {
      fireEvent.error(img);
    }
    expect(screen.getByLabelText('Foto indisponível de Baunilha Black')).toBeTruthy();
    const button = screen.getAllByRole('button', { name: 'Ler mais', hidden: true })[0];
    expect(button).toBeTruthy();
    if (button) {
      fireEvent.click(button);
      expect(button.getAttribute('aria-expanded')).toBe('true');
    }
    expect(container.textContent).toContain(catalogo[0]?.descricao);
  });
  it('renderiza o palco com apenas o item visível decodificado e todos os 18 links de WhatsApp acessíveis', () => {
    const { container } = render(<Vitrine />);

    expect(container.querySelector('#produtos')).not.toBeNull();
    expect(container.querySelectorAll('article[data-slug]')).toHaveLength(18);

    const stageImages = container.querySelectorAll('picture img');
    const stageSources = container.querySelectorAll('picture source[type="image/avif"]');
    expect(stageImages).toHaveLength(1);
    expect(stageSources).toHaveLength(1);
    expect(stageImages[0]?.getAttribute('width')).toBe('640');
    expect(stageImages[0]?.getAttribute('height')).toBe('853');
    expect(stageImages[0]?.getAttribute('src')).toMatch(/\.webp/);

    for (const item of catalogo) {
      const card = container.querySelector(`article[data-slug="${item.slug}"]`);
      expect(card).not.toBeNull();
      const link = card?.querySelector('a[href]');
      expect(link?.getAttribute('href')).toBe(item.whatsappUrl);
    }

    expect(
      screen.getByRole('button', { name: /^Ver Sândalo \(Incensos Lua Arcana, R\$ 15,00\)$/i }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', {
        name: /^Ver Sândalo \(Incensos Naturais Artesanais, R\$ 18,00\)$/i,
      }),
    ).toBeTruthy();
  });

  it('oferece chips com as duas coleções reais, sem marca d’água, e navegação por teclado até outro produto', () => {
    const { container } = render(<Vitrine />);

    expect(container.querySelector('[data-vt-word]')).toBeNull();

    const chipGroup = screen.getByRole('group', { name: 'Coleção dos produtos' });
    const chips = Array.from(chipGroup.querySelectorAll('button')).map((btn) => btn.textContent);
    expect(chips).toEqual([
      'Incensos Lua Arcana · R$ 15,00',
      'Incensos Naturais Artesanais · R$ 18,00',
    ]);

    const artesanaisChip = screen.getByText('Incensos Naturais Artesanais · R$ 18,00');
    fireEvent.click(artesanaisChip);
    expect(artesanaisChip.getAttribute('aria-pressed')).toBe('true');

    const imgAfterSelect = container.querySelector('picture img');
    expect(imgAfterSelect?.getAttribute('alt')).toContain('Incensos Naturais Artesanais');
    expect(container.querySelectorAll('picture img')).toHaveLength(1);

    const sandaloCalmoBtn = screen.getByRole('button', {
      name: /^Ver Sândalo \(Incensos Lua Arcana, R\$ 15,00\)$/i,
    });
    fireEvent.click(sandaloCalmoBtn);
    const imgAfterFocus = container.querySelector('picture img');
    expect(imgAfterFocus?.getAttribute('alt')).toContain('Para Acalmar');
  });

  it('exibe fallback de erro D2 quando falha ou recebe lista vazia', () => {
    const first = render(<Vitrine erro />);
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível carregar o catálogo.');
    const fallbackLink = screen.getByRole('link', { name: /Ver catálogo no WhatsApp/i });
    expect(fallbackLink.getAttribute('href')).toBe('https://wa.me/c/556892627164');
    first.unmount();

    render(<Vitrine itens={[]} />);
    expect(screen.getByRole('alert').textContent).toContain('Não foi possível carregar o catálogo.');
  });

  it('delega o seletor de coleção via âncora ao Lenis e monta/desmonta em StrictMode sem erros', () => {
    vi.stubGlobal('scrollTo', vi.fn());
    vi.stubGlobal('matchMedia', () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
    }));

    document.documentElement.classList.add('lenis');
    const clickSpy = vi.fn();
    window.addEventListener('click', clickSpy);

    const view = render(
      <StrictMode>
        <Vitrine />
      </StrictMode>,
    );

    const artesanaisChip = screen.getByText('Incensos Naturais Artesanais · R$ 18,00');
    fireEvent.click(artesanaisChip);

    expect(clickSpy).toHaveBeenCalled();
    const anchor = view.container.querySelector('a[href^="#vitrine-produto-"]');
    expect(anchor?.getAttribute('href')).toBe('#vitrine-produto-laranja-pimenta');

    window.removeEventListener('click', clickSpy);
    expect(() => view.unmount()).not.toThrow();
  });
});
