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
  expect(title?.textContent).toBe('Sua próxima intenção começa aqui.');

  const buttons = container.querySelectorAll('a[class*="btn"]');
  expect(buttons).toHaveLength(2);

  const ringSvg = container.querySelector('[class*="moon-ring"] svg');
  expect(ringSvg).not.toBeNull();
  const moon = container.querySelector('[data-cta-tier]');
  expect(moon?.getAttribute('data-cta-tier')).toBe('estatico');
  expect(moon?.className).toContain('moon-simplified');
});

test('só libera a leitura com o disco assentado e trava após concluir', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));

  const { container } = render(<Cta />);
  const section = container.querySelector<HTMLElement>('#catalogo')!;
  const sticky = section.firstElementChild!;
  Object.defineProperty(section, 'offsetHeight', { value: 1300 });
  Object.defineProperty(sticky, 'offsetHeight', { value: 1000 });
  const rect = vi.spyOn(section, 'getBoundingClientRect');

  for (const [top, sweeping] of [[-220, true], [-270, false], [-260, false], [-100, false]] as const) {
    rect.mockReturnValue(new DOMRect(0, top, 390, 1300));
    window.dispatchEvent(new Event('scroll'));
    expect(section.hasAttribute('data-cta-sweeping')).toBe(sweeping);
    expect(Number(section.style.getPropertyValue('--cta-reading')) < 1).toBe(sweeping);
    expect(section.hasAttribute('data-cta-reveal')).toBe(!sweeping);
  }

  vi.stubGlobal('innerHeight', 1100);
  rect.mockReturnValue(new DOMRect(0, -200, 390, 1300));
  window.dispatchEvent(new Event('resize'));
  expect(section.hasAttribute('data-cta-sweeping')).toBe(false);
  expect(section.style.getPropertyValue('--cta-reading')).toBe('1');
  expect(section.hasAttribute('data-cta-reveal')).toBe(true);

  const catalogLink = section.querySelector('a')!;
  catalogLink.focus();
  expect(section.hasAttribute('data-cta-reveal')).toBe(false);
  catalogLink.blur();
  window.dispatchEvent(new Event('scroll'));
  expect(section.hasAttribute('data-cta-reveal')).toBe(false);
  expect(section.hasAttribute('data-cta-sweeping')).toBe(false);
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
