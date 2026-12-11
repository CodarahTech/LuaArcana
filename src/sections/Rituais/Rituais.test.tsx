import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { createSectionProgress } from '../../hooks/sectionProgress';
import type { SectionProgressController } from '../../hooks/sectionScroll';
import { createSectionStore } from '../../hooks/sectionScrollStore';
import type { SectionAdapter } from '../../hooks/sectionRegistry';
import { Rituais } from './Rituais';
import { fases } from '../../data/fases';

const state = vi.hoisted(() => ({
  controller: undefined as SectionProgressController | undefined,
  adapter: undefined as SectionAdapter | undefined,
}));
vi.mock('../../hooks/useThreeHost', () => ({ useThreeHost: vi.fn() }));
vi.mock('../../hooks/useSectionAdapter', () => ({
  useSectionAdapter(adapter: SectionAdapter) {
    state.adapter = adapter;
    return { controller: state.controller };
  },
}));

afterEach(() => {
  cleanup();
  state.controller = undefined;
  window.sessionStorage.clear();
  window.history.replaceState(null, '', '/');
});

test('selects the four phases locally and keeps the matching product and photo', () => {
  const { container } = render(<Rituais />);
  expect(container.querySelectorAll('[id^="ritual-"]')).toHaveLength(4);
  const disk = container.querySelector('img[src*="/rituais/luas/"]');
  expect(disk?.getAttribute('srcset')).toContain('nova-384.webp 384w');
  const host = container.querySelector('[data-incense-host]');

  for (const { id, nome, incenso } of fases) {
    const tab = screen.getByRole('link', { name: nome });
    expect(tab.getAttribute('href')).toBe('#ritual-' + id);
    fireEvent.click(tab);
    expect(location.hash).toBe('#ritual-' + id);
    expect(tab.getAttribute('aria-current')).toBe('step');
    const link = screen.getByRole('link', { name: (name) => name.includes(incenso.nome) });
    expect(link.textContent).toContain(incenso.preco);
    expect(link.getAttribute('href')).toBe(incenso.whatsappUrl);
    expect(link.querySelector('picture img')?.getAttribute('src')).toContain(incenso.slug);
    expect(container.querySelector('[data-incense-host]')).toBe(host);
  }
});

test('maps each core gesture step to the matching phase in both directions', () => {
  const core = createSectionProgress(createSectionStore(), () => false);
  state.controller = { setProgress: vi.fn() };
  const { container } = render(<Rituais />);
  const adapter = state.adapter;
  if (!adapter) {
    throw new Error('Rituais did not register its adapter');
  }
  expect(adapter.progress?.ids).toEqual(['ritual-nova', 'ritual-crescente', 'ritual-cheia', 'ritual-minguante']);
  expect(adapter.resolveProgressAnchor?.('ritual-cheia')).toEqual({ kind: 'steps', step: 'ritual-cheia' });
  expect(adapter.resolveProgressAnchor?.('other')).toBeUndefined();
  expect(container.querySelector('[data-section-drag]')).not.toBeNull();

  act(() => core.prepare(adapter, { direction: 1 }));
  expect(screen.getByRole('link', { name: 'Lua Nova' }).getAttribute('aria-current')).toBe('step');
  for (const fase of fases.slice(1)) {
    act(() => { expect(core.advance(adapter, 1)).toBe(true); });
    expect(screen.getByRole('link', { name: fase.nome }).getAttribute('aria-current')).toBe('step');
  }
  expect(core.advance(adapter, 1)).toBe(false);
  for (const fase of fases.slice(0, -1).reverse()) {
    act(() => { expect(core.advance(adapter, -1)).toBe(true); });
    expect(screen.getByRole('link', { name: fase.nome }).getAttribute('aria-current')).toBe('step');
  }
  expect(core.advance(adapter, -1)).toBe(false);
  act(() => core.prepare(adapter, { direction: -1 }));
  expect(screen.getByRole('link', { name: 'Minguante' }).getAttribute('aria-current')).toBe('step');
});

test('delegates a phase link to the core without an independent selection', () => {
  const setProgress = vi.fn(() => false);
  state.controller = { setProgress };
  render(<Rituais />);
  const cheia = screen.getByRole('link', { name: 'Lua Cheia' });
  fireEvent.click(cheia);
  expect(setProgress).toHaveBeenCalledWith('rituais', { kind: 'steps', step: 'ritual-cheia' }, { hash: '#ritual-cheia' });
  expect(cheia.getAttribute('aria-current')).toBe('false');
});

test('uses a direct local hash without the controller', async () => {
  window.history.replaceState(null, '', '#ritual-minguante');
  render(<Rituais />);
  await waitFor(() => expect(screen.getByRole('link', { name: 'Minguante' }).getAttribute('aria-current')).toBe('step'));
});

test('keeps the moon disk mounted when history restores a phase without animation', () => {
  const { container } = render(<Rituais />);
  const disk = container.querySelector('img[src*="/rituais/luas/"]');
  expect(disk).not.toBeNull();
  act(() => state.adapter?.onProgress?.({
    progress: { kind: 'steps', step: 'ritual-minguante' },
    phase: 'prepare', source: 'restore', direction: 0, reducedMotion: false,
  }));
  expect(screen.getByRole('link', { name: 'Minguante' }).getAttribute('aria-current')).toBe('step');
  expect(container.querySelector('img[src*="/rituais/luas/"]')).toBe(disk);
});
