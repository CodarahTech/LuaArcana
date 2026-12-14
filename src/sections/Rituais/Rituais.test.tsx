import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import * as qualityModule from '../../app/quality';
import { fases } from '../../data/fases';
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
