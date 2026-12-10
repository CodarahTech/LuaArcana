import { StrictMode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Manifesto } from '../Manifesto/Manifesto';
import { Marquee } from '../Marquee/Marquee';
import { Rituais } from '../Rituais/Rituais';
import { Cta } from './Cta';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('exibe âncora #catalogo, Instagram confirmado e links de catálogo/WhatsApp', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));

  const { container } = render(<Cta />);
  expect(container.querySelector('#catalogo')).not.toBeNull();

  const catalogLink = screen.getByRole('link', { name: /Ver catálogo completo/i });
  expect(catalogLink.getAttribute('href')).toBe('https://wa.me/c/556892627164');

  const instagramLink = screen.getByRole('link', { name: /Instagram/i });
  expect(instagramLink.getAttribute('href')).toBe('https://www.instagram.com/_luaarcana');

  const whatsappLink = screen.getByRole('link', { name: /Falar no WhatsApp/i });
  expect(whatsappLink.getAttribute('href')).toBe('https://wa.me/556892627164');
});

test('não exibe eyebrow e mantém título e botões sem mistura de cor', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));

  const { container } = render(<Cta />);
  expect(screen.queryByText(/Catálogo completo no WhatsApp/i)).toBeNull();

  const title = container.querySelector('#catalogo-titulo');
  expect(title).not.toBeNull();
  expect(title?.className).toContain('title');

  const buttons = container.querySelectorAll('a[class*="btn"]');
  expect(buttons).toHaveLength(2);

  const ringSvg = container.querySelector('[class*="moon-ring"] svg');
  expect(ringSvg).not.toBeNull();
  const moon = container.querySelector('[data-cta-tier]');
  expect(moon?.getAttribute('data-cta-tier')).toBe('estatico');
  expect(moon?.className).toContain('moon-simplified');
});

test('monta e desmonta todas as seções da fatia 2b em StrictMode sem erros', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));

  const page = render(
    <StrictMode>
      <Manifesto />
      <Rituais />
      <Marquee />
      <Cta />
    </StrictMode>,
  );

  expect(page.container.querySelectorAll('section')).toHaveLength(4);
  page.unmount();
});
