import { StrictMode } from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { catalogo } from '../../data/catalogo.js';
import { Vitrine } from './Vitrine.tsx';
import { rotuloColecao, type ProdutoVitrine } from './vitrineCatalog';

function produto(preco: string, precoCentavos: number | null): ProdutoVitrine {
  return {
    slug: `item-${preco}`,
    nome: 'Item',
    linha: 'Linha',
    categoria: 'incensario',
    colecao: 'Coleção',
    preco,
    precoCentavos,
    descricao: 'Descrição',
    whatsappUrl: 'https://wa.me/556892627164',
    dimensoes: { largura: 640, altura: 853 },
  };
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Vitrine', () => {
  it('vincula as coleções a fragmentos de produtos e só permite pedir itens disponíveis', () => {
    const { container } = render(<Vitrine />);
    expect(container.querySelector('#produtos')).not.toBeNull();
    expect(container.querySelector('[data-vt-sticky]')).toBeNull();
    expect(container.querySelectorAll('[data-vt-grid]')).toHaveLength(6);
    expect(container.querySelectorAll('article[data-slug]')).toHaveLength(catalogo.length);
    const itens: readonly ProdutoVitrine[] = catalogo;
    for (const item of itens) {
      const card = container.querySelector(`#vitrine-produto-${item.slug}`);
      const order = card?.querySelector('a[href]');
      if (item.emEstoque === false) {
        expect(order).toBeNull();
        expect(card?.textContent).toContain('Fora de estoque');
      } else {
        expect(order?.getAttribute('href')).toBe(item.whatsappUrl);
      }
    }
    const chip = screen.getByRole('link', { name: 'Incensos Naturais Artesanais' });
    expect(chip.getAttribute('href')).toBe('#vitrine-produto-laranja-pimenta');
  });

  it('mostra as coleções de incenso primeiro e depois as quatro novas', () => {
    const { container } = render(<Vitrine />);
    const titulos = [...container.querySelectorAll('h3')].map((h3) => h3.textContent);
    expect(titulos).toEqual([
      'Incensos Lua Arcana',
      'Incensos Naturais Artesanais',
      'Palo Santo',
      'Incensários e Castiçais',
      'Tarots e Baralhos',
      'Cristais',
    ]);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Incensos para cada intenção.',
    );
  });

  it('só põe preço no chip quando todos os itens da coleção custam o mesmo', () => {
    render(<Vitrine />);
    const nav = screen.getByRole('navigation', { name: 'Coleção dos produtos' });
    const chips = [...nav.querySelectorAll('a')].map((link) => link.textContent);
    expect(chips).toEqual([
      'Incensos Lua Arcana · R$ 18,00',
      'Incensos Naturais Artesanais',
      'Palo Santo',
      'Incensários e Castiçais',
      'Tarots e Baralhos',
      'Cristais',
    ]);
    expect(screen.getByRole('link', { name: 'Palo Santo' }).getAttribute('href')).toBe(
      '#vitrine-produto-palo-santo-natural',
    );
  });

  it('monta o rótulo do chip a partir dos preços da coleção', () => {
    const iguais = [produto('R$ 60,00', 6000), produto('R$ 60,00', 6000)];
    expect(rotuloColecao('Coleção', iguais)).toBe('Coleção · R$ 60,00');
    const mistos = [produto('R$ 20,00', 2000), produto('Sob consulta', null)];
    expect(rotuloColecao('Coleção', mistos)).toBe('Coleção');
    const sobConsulta = [produto('Sob consulta', null), produto('Sob consulta', null)];
    expect(rotuloColecao('Coleção', sobConsulta)).toBe('Coleção');
  });

  it('mostra "Sob consulta" no cartão e pede no WhatsApp sem citar preço', () => {
    const { container } = render(<Vitrine />);
    const card = container.querySelector('#vitrine-produto-baralho-exu');
    expect(card?.querySelector('strong')?.textContent).toBe('Sob consulta');
    const link = card?.querySelector('a[href^="https://wa.me/"]');
    const texto = new URL(link?.getAttribute('href') ?? '').searchParams.get('text');
    expect(texto).toBe('Olá! Tenho interesse em Baralho Exu — Tarots e Baralhos.');
  });

  it('exibe a quantidade antes do preço e tira o pedido do cartão e dos detalhes sem estoque', () => {
    const base = produto('R$ 38,00', 3800);
    const item = { ...base, slug: 'incenso-indisponivel', emEstoque: false, unidades: 9 };
    const proto = HTMLDialogElement.prototype;
    Object.assign(proto, { showModal: vi.fn(), close: vi.fn() });
    try {
      const { container } = render(<Vitrine itens={[item]} />);
      const price = container.querySelector('article strong');
      expect(price?.textContent).toBe('R$ 38,00');
      expect(price?.previousElementSibling?.textContent).toBe('Linha · 9 varetas');
      fireEvent.click(screen.getByRole('button', { name: /Ver detalhes/ }));
      const dialog = container.querySelector('dialog');
      expect(dialog?.textContent).toContain('Fora de estoque');
      expect(dialog?.querySelector('a[href]')).toBeNull();
    } finally {
      cleanup();
      Reflect.deleteProperty(proto, 'showModal');
      Reflect.deleteProperty(proto, 'close');
    }
  });

  it('só descreve a foto como incenso na categoria incenso e mostra os novos produtos inteiros', async () => {
    const { container } = render(<Vitrine />);
    const incenso = await screen.findByAltText(/^Incenso Baunilha Black/);
    expect(incenso.className).not.toContain('image-inteira');
    const baralho = await screen.findByAltText(
      'Baralho Exu — 36 cartas explicativas (Tarots e Baralhos)',
    );
    expect(baralho.className).toContain('image-inteira');
    for (const item of catalogo) {
      const img = container.querySelector(`#vitrine-produto-${item.slug} img`);
      expect(img?.getAttribute('alt')?.startsWith('Incenso ')).toBe(item.categoria === 'incenso');
    }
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

  it('mantém o botão de detalhes quando a miniatura falha', async () => {
    const { container } = render(<Vitrine />);
    const img = await screen.findByAltText(/Incenso Baunilha Black/);
    fireEvent.error(img);
    expect(screen.getByLabelText('Foto indisponível de Baunilha Black')).toBeTruthy();
    expect(
      screen
        .getByRole('button', { name: /Ver detalhes de Baunilha Black/ })
        .getAttribute('aria-haspopup'),
    ).toBe('dialog');
    expect(container.querySelector('details')).toBeNull();
    expect(container.querySelector('[data-vt-puff]')).toBeNull();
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
    expect(view.container.querySelectorAll('article[data-slug]')).toHaveLength(catalogo.length);
    expect(() => view.unmount()).not.toThrow();
  });
});
