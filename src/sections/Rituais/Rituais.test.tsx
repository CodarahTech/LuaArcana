import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { createSectionStore } from '../../hooks/sectionScrollStore';
import type { SectionAdapter } from '../../hooks/sectionRegistry';
import { Rituais } from './Rituais';
import { fases } from '../../data/fases';

const state = vi.hoisted(() => ({
  controller: undefined as { store: ReturnType<typeof createSectionStore> } | undefined,
  adapter: undefined as SectionAdapter | undefined,
}));
vi.mock('../../hooks/useThreeHost', () => ({ useThreeHost: vi.fn() }));
vi.mock('../../hooks/useSectionAdapter', () => ({
  useSectionAdapter(adapter: SectionAdapter) {
    state.adapter = adapter;
    return { controller: state.controller };
  },
}));
vi.mock('../../hooks/sectionScrollAccess', () => ({ getSectionScroll: () => state.controller }));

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

test('restores the saved selection and lets a direct anchor override it', async () => {
  state.controller = { store: createSectionStore() };
  state.controller.store.save('rituais', { phase: 'crescente' });
  const first = render(<Rituais />);
  await waitFor(() => expect(screen.getByRole('link', { name: 'Crescente' }).getAttribute('aria-current')).toBe('step'));
  act(() => state.adapter?.selectAnchor?.('ritual-cheia'));
  expect(state.controller.store.read('rituais')).toEqual({ phase: 'cheia' });
  first.unmount();
  render(<Rituais />);
  await waitFor(() => expect(screen.getByRole('link', { name: 'Lua Cheia' }).getAttribute('aria-current')).toBe('step'));
});

test('uses a direct local hash without the controller', async () => {
  window.history.replaceState(null, '', '#ritual-minguante');
  render(<Rituais />);
  await waitFor(() => expect(screen.getByRole('link', { name: 'Minguante' }).getAttribute('aria-current')).toBe('step'));
});
