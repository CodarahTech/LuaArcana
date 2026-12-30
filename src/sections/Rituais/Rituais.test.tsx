import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import * as qualityModule from '../../app/quality';
import { fases } from '../../data/fases';
import * as moonFramesModule from './moonFrames';
import { PhaseMoonDisk } from './PhaseMoonDisk';
import { SuggestedIncenseList } from './RituaisParts';

afterEach(() => {
  vi.restoreAllMocks();
  cleanup();
});

test('troca a imagem do incenso de canto conforme a fase ativa', () => {
  const { rerender } = render(<SuggestedIncenseList fases={fases} activeIndex={0} />);

  const getCornerIncense = () => {
    const imgs = document.querySelectorAll('img[aria-hidden="true"]');
    return [...imgs].find((img) =>
      img.getAttribute('src')?.includes('rituais/incenso-canto-'),
    );
  };

  for (const [index, fase] of fases.entries()) {
    rerender(<SuggestedIncenseList fases={fases} activeIndex={index} />);
    const img = getCornerIncense();
    expect(img).toBeTruthy();
    expect(img?.getAttribute('src')).toContain(
      `rituais/incenso-canto-${fase.incenso.slug}.webp`,
    );
  }
});

test('exibe o incenso fora de estoque sem link de pedido e mantém o link do disponível', () => {
  const { rerender } = render(<SuggestedIncenseList fases={fases} activeIndex={0} />);

  expect(screen.getByText('Fora de estoque')).toBeTruthy();
  expect(screen.queryByRole('link')).toBeNull();

  rerender(<SuggestedIncenseList fases={fases} activeIndex={2} />);
  expect(screen.queryByText('Fora de estoque')).toBeNull();
  expect(screen.getByRole('link').getAttribute('href')).toBe(fases[2]?.incenso.whatsappUrl);
});

test('não executa crossfade no card de incenso quando a qualidade é baixo', () => {
  vi.spyOn(qualityModule, 'useQuality').mockReturnValue('baixo');
  const animateSpy = vi.fn();
  const originalAnimate = HTMLElement.prototype.animate;
  HTMLElement.prototype.animate = animateSpy as unknown as typeof HTMLElement.prototype.animate;
  try {
    const { rerender } = render(<SuggestedIncenseList fases={fases} activeIndex={0} />);
    rerender(<SuggestedIncenseList fases={fases} activeIndex={1} />);
    expect(animateSpy).not.toHaveBeenCalled();
  } finally {
    HTMLElement.prototype.animate = originalAnimate;
  }
});

test('mantém crossfade da lua em qualidade baixo sem reduced motion e troca instantaneamente com reduced motion', () => {
  vi.spyOn(qualityModule, 'useQuality').mockReturnValue('baixo');
  const showSpy = vi.fn();
  vi.spyOn(moonFramesModule, 'bindMoonFrames').mockReturnValue({
    show: showSpy,
    dispose: vi.fn(),
  });
  const originalDecode = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = vi.fn().mockResolvedValue(undefined);
  const originalMatchMedia = window.matchMedia;
  let reduced = false;
  window.matchMedia = vi.fn().mockImplementation((query: string) => {
    let matches = false;
    if (query === '(prefers-reduced-motion: reduce)') {
      matches = reduced;
    }
    return {
      matches,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    };
  }) as unknown as typeof window.matchMedia;

  try {
    const { rerender, unmount } = render(<PhaseMoonDisk frame={0} animate={false} />);
    rerender(<PhaseMoonDisk frame={2} animate={false} />);
    expect(showSpy).toHaveBeenLastCalledWith(2, true);
    unmount();

    reduced = true;
    showSpy.mockClear();
    const reducedRender = render(<PhaseMoonDisk frame={0} animate={false} />);
    reducedRender.rerender(<PhaseMoonDisk frame={2} animate={false} />);
    expect(showSpy).toHaveBeenLastCalledWith(2, false);
  } finally {
    HTMLImageElement.prototype.decode = originalDecode;
    window.matchMedia = originalMatchMedia;
  }
});
