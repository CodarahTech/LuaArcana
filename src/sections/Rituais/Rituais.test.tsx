import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { fases } from '../../data/fases';
import { SuggestedIncenseList } from './RituaisParts';

afterEach(cleanup);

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
