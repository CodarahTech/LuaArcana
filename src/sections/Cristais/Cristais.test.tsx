import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cristais, incensoDoCristal } from '../../data/cristais';
import { createSectionStore, SECTION_STATE_KEY } from '../../hooks/sectionScrollStore';
import { Cristais } from './Cristais';

const mockSectionAdapter = vi.hoisted(() => vi.fn());

vi.mock('../../hooks/useSectionAdapter', () => ({ useSectionAdapter: mockSectionAdapter }));
vi.mock('../../hooks/useThreeHost', () => ({ useThreeHost: vi.fn() }));
vi.mock('./useCrystalPreload', () => ({ useCrystalPreload: vi.fn() }));
vi.mock('./caveAtmosphere', () => ({ bindCaveAtmosphere: vi.fn() }));

beforeEach(() => {
  window.sessionStorage.removeItem(SECTION_STATE_KEY);
  mockSectionAdapter.mockReturnValue({
    controller: { store: createSectionStore() },
    mounted: true,
    visible: true,
  });
});

afterEach(cleanup);

test('expõe a tabela de 12 cristais e anuncia a seleção no painel', () => {
  render(<Cristais />);
  const table = screen.getByRole('group', { name: 'Cristais' });
  const details = screen.getByRole('complementary', { name: 'Detalhes do cristal' });
  expect(within(table).getAllByRole('button')).toHaveLength(12);
  expect(within(details).getByRole('heading', { name: 'Ametista' })).toBeTruthy();
  const quartz = within(table).getByRole('button', { name: /quartzo rosa/i });
  fireEvent.click(quartz);
  expect(quartz.getAttribute('aria-pressed')).toBe('true');
  expect(details.querySelector('[aria-live="polite"]')?.textContent).toContain('Quartzo Rosa');
  expect(within(details).getByText('Palo Santo')).toBeTruthy();
  expect(new Set(cristais.map(({ forma }) => forma)).size).toBe(5);
});

test('abre combinações por botão e associa somente SKUs de mesmo nome', () => {
  render(<Cristais />);
  const combination = screen.getByRole('button', { name: 'Para limpar a casa' });
  expect(combination.getAttribute('aria-expanded')).toBe('false');
  const body = document.getElementById(combination.getAttribute('aria-controls') ?? '');
  expect(body?.closest('[inert]')).toBeTruthy();
  fireEvent.click(combination);
  expect(combination.getAttribute('aria-expanded')).toBe('true');
  expect(body?.closest('[inert]')).toBeNull();
  expect(body?.textContent).toContain('Arruda');
  expect(incensoDoCristal('palo-santo').produto?.slug).toBe('palo-santo');
  expect(incensoDoCristal('salvia-branca').produto).toBeUndefined();
});

test('mantém o sprite anterior visível quando o próximo falha e tenta novamente na seleção seguinte', async () => {
  const originalImage = globalThis.Image;
  const attempts: string[] = [];
  let shouldFailNext = true;

  class MockImage {
    src = '';
    decode() {
      attempts.push(this.src);
      if (shouldFailNext) {
        return Promise.reject(new Error('network abort'));
      }
      return Promise.resolve();
    }
  }

  globalThis.Image = MockImage as unknown as typeof Image;
  try {
    render(<Cristais />);
    const table = screen.getByRole('group', { name: 'Cristais' });
    const details = screen.getByRole('complementary', { name: 'Detalhes do cristal' });
    const img = () => details.querySelector('img');
    expect(img()?.getAttribute('src')).toBe('/cristais/cristal-01.webp');

    await act(async () => {
      fireEvent.click(within(table).getByRole('button', { name: /quartzo rosa/i }));
      await Promise.resolve();
    });
    expect(img()?.getAttribute('src')).toBe('/cristais/cristal-01.webp');

    shouldFailNext = false;
    await act(async () => {
      fireEvent.click(within(table).getByRole('button', { name: /quartzo transparente/i }));
      await Promise.resolve();
    });
    expect(img()?.getAttribute('src')).toBe('/cristais/cristal-03.webp');

    await act(async () => {
      fireEvent.click(within(table).getByRole('button', { name: /quartzo rosa/i }));
      await Promise.resolve();
    });
    expect(img()?.getAttribute('src')).toBe('/cristais/cristal-02.webp');
    expect(attempts).toEqual([
      '/cristais/cristal-02.webp',
      '/cristais/cristal-03.webp',
      '/cristais/cristal-02.webp',
    ]);
  } finally {
    globalThis.Image = originalImage;
  }
});
