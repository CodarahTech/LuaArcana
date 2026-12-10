import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, expect, test, vi } from 'vitest';
import { cristais, incensoDoCristal } from '../../data/cristais';
import { Cristais } from './Cristais';

vi.mock('../../hooks/useThreeHost', () => ({ useThreeHost: vi.fn() }));
vi.mock('./useCrystalPreload', () => ({ useCrystalPreload: vi.fn() }));
vi.mock('./caveAtmosphere', () => ({ bindCaveAtmosphere: vi.fn() }));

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
