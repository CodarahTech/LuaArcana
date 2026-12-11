import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Rituais } from './Rituais';
import { fases } from '../../data/fases';
import { phaseAt } from './ritualProgress';

vi.mock('../../hooks/useThreeHost', () => ({ useThreeHost: vi.fn() }));
vi.mock('gsap', () => ({ default: { registerPlugin: vi.fn() } }));
vi.mock('gsap/ScrollTrigger', () => ({ ScrollTrigger: { create: vi.fn() } }));

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('lenis');
  vi.unstubAllGlobals();
});

test('liga os controles às quatro âncoras e delega o clique ao Lenis sem perder a navegação nativa', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.mocked(ScrollTrigger.create).mockReturnValue({
    progress: 0,
    kill: vi.fn(),
  } as unknown as ScrollTrigger);
  const { container } = render(<Rituais />);
  const nova = screen.getByRole('link', { name: 'Lua Nova' });
  const cheia = screen.getByRole('link', { name: 'Lua Cheia' });
  expect(nova.getAttribute('aria-current')).toBe('step');
  expect(cheia.getAttribute('aria-current')).toBe('false');
  expect(cheia.getAttribute('href')).toBe('#ritual-cheia');
  expect(container.querySelector('#ritual-cheia')).not.toBeNull();
  expect(container.querySelectorAll('[id^="ritual-"]')).toHaveLength(4);

  document.documentElement.classList.add('lenis');
  const listener = vi.fn();
  window.addEventListener('click', listener, { once: true });
  cheia.focus();
  expect(document.activeElement).toBe(cheia);
  expect(fireEvent.click(cheia)).toBe(false);
  expect(listener).toHaveBeenCalledOnce();
  expect(nova.getAttribute('aria-current')).toBe('step');
});

test('renderiza o disco responsivo e sincroniza os controles com o progresso', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.mocked(ScrollTrigger.create).mockReturnValue({
    progress: 0,
    kill: vi.fn(),
  } as unknown as ScrollTrigger);
  const { container } = render(<Rituais />);
  const config = vi.mocked(ScrollTrigger.create).mock.calls.at(-1)?.[0];
  const image = container.querySelector('img[src*="/rituais/luas/"]');
  expect(image?.getAttribute('srcset')).toContain('nova-384.webp 384w');
  expect(image?.getAttribute('srcset')).toContain('nova-640.webp 640w');
  act(() => config?.onUpdate?.({ progress: 0.02 } as ScrollTrigger));
  expect(screen.getByRole('link', { name: 'Lua Nova' }).getAttribute('aria-current')).toBe('step');
  act(() => config?.onUpdate?.({ progress: 0.66 } as ScrollTrigger));
  expect(screen.getByRole('link', { name: 'Lua Cheia' }).getAttribute('aria-current')).toBe('step');
  act(() => config?.onUpdate?.({ progress: 0.05 } as ScrollTrigger));
  expect(screen.getByRole('link', { name: 'Lua Nova' }).getAttribute('aria-current')).toBe('step');
  expect([0, 0.33, 0.66, 1].map(phaseAt)).toEqual([0, 1, 2, 3]);
});

test('mantém o mesmo host e usa nome, preço, foto e link do SKU de cada fase', () => {
  vi.stubGlobal('matchMedia', () => ({
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.mocked(ScrollTrigger.create).mockReturnValue({
    progress: 0,
    kill: vi.fn(),
  } as unknown as ScrollTrigger);
  const { container } = render(<Rituais />);
  const config = vi.mocked(ScrollTrigger.create).mock.calls.at(-1)?.[0];
  const host = container.querySelector('[data-incense-host]');
  expect(host).not.toBeNull();
  expect(fases.map(({ incenso }) => incenso.slug)).toEqual([
    'salvia-e-roma',
    'laranja-e-cravo',
    'rosas-e-sandalo',
    'turmalina-negra',
  ]);

  for (const [index, { incenso }] of fases.entries()) {
    act(() => config?.onUpdate?.({ progress: index / 3 } as ScrollTrigger));
    const link = screen.getByRole('link', { name: (name) => name.includes(incenso.nome) });
    expect(link.textContent).toContain(incenso.preco);
    expect(link.getAttribute('href')).toBe(incenso.whatsappUrl);
    expect(link.querySelector('picture img')?.getAttribute('src')).toContain(incenso.slug);
    expect(container.querySelector('[data-incense-host]')).toBe(host);
    expect(host?.getAttribute('data-product')).toBe(incenso.slug);
  }
});
