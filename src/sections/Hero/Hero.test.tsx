import { StrictMode } from 'react';
import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { Hero } from './Hero';

function stubIntersectionObserver() {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test('renderiza pôster estático e conteúdo acessível em reduced motion sem carregar Three.js', () => {
  stubIntersectionObserver();
  vi.stubGlobal('matchMedia', () => ({
    matches: true,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));

  const { container } = render(<Hero />);
  const heading = screen.getByRole('heading', { level: 1, name: 'Lua Arcana · Incensos e incensários' });
  expect(heading).toBeTruthy();
  expect(screen.getByText('Acenda uma intenção.')).toBeTruthy();

  const poster = container.querySelector('#hero img');
  expect(poster?.getAttribute('width')).toBe('1600');
  expect(poster?.getAttribute('height')).toBe('900');
  expect(poster?.getAttribute('fetchpriority')).toBe('high');
  expect(container.querySelector('#hero canvas')).toBeNull();
});

test('monta e desmonta Hero em StrictMode sem erros', () => {
  stubIntersectionObserver();
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));

  const page = render(
    <StrictMode>
      <Hero />
    </StrictMode>,
  );

  expect(page.container.querySelector('#hero')).not.toBeNull();
  page.unmount();
});
