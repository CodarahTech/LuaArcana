import { waitFor } from '@testing-library/react';
import { expect, test, vi } from 'vitest';
import { sectionScrollConfig as config } from './sectionScrollConfig';
import { fixture, steps } from './sectionScrollTestFixture';
import { SECTION_STATE_KEY } from './sectionScrollStore';

test('deep link seleciona conteúdo local e Back/Forward restauram fração e foco', async () => {
  const view = fixture('#inner');
  await waitFor(() => expect(view.selection).toHaveBeenCalledWith('inner'));
  expect(window.scrollY).toBe(500);
  expect(document.activeElement?.textContent).toBe('Alta');
  view.scroll(850);
  expect(view.controller.navigate('#last')).toBe(true);
  expect(location.hash).toBe('#last');
  history.back();
  await waitFor(() => expect(window.scrollY).toBe(850));
  expect(location.hash).toBe('#inner');
  expect(view.selection).toHaveBeenCalledTimes(2);
  history.forward();
  await waitFor(() => expect(window.scrollY).toBe(1800));
  expect(location.hash).toBe('#last');
  expect(document.activeElement?.textContent).toBe('Final');
});

test('resize preserva leitura e movimento reduzido deixa a rolagem livre', async () => {
  const view = fixture();
  view.controller.navigate('#tall');
  view.scroll(850);
  view.resize(800);
  await waitFor(() => expect(window.scrollY).toBe(750));
  expect(location.hash).toBe('#tall');
  view.reduce(true);
  expect(view.wheel(20)).toBe(false);
  expect(view.key('PageDown')).toBe(false);
  expect(document.documentElement.hasAttribute('data-section-scroll-snap')).toBe(false);
  expect(document.querySelector('#tall')?.hasAttribute('data-section-scroll-stop')).toBe(false);
  expect(document.querySelector('#short')?.hasAttribute('data-section-scroll-stop')).toBe(false);
  view.controller.navigate('#short');
  expect(window.scrollY).toBe(0);
  view.reduce(false);
  expect(document.documentElement.hasAttribute('data-section-scroll-snap')).toBe(false);
  view.advance(config.cooldownMs + 10);
  expect(view.key('PageDown')).toBe(true);
  expect(window.scrollY).toBe(500);
});

test('a navigation command supersedes a queued history restoration', async () => {
  const view = fixture();
  let finish: (() => void) | undefined;
  const scroll = vi.fn((top: number, _instant: boolean, complete?: () => void) => {
    finish = () => {
      view.scroll(top);
      complete?.();
    };
  });
  view.controller.setDriver({ scroll, cancel: vi.fn() });
  history.replaceState(null, '', '/#inner');
  window.dispatchEvent(new PopStateEvent('popstate'));
  expect(view.controller.navigate('#last')).toBe(true);
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  expect(scroll).toHaveBeenCalledTimes(1);
  finish?.();
  expect(location.hash).toBe('#last');
});

test('recarregar ignora progresso salvo e o histórico restaura o passo da entrada', async () => {
  sessionStorage.setItem(SECTION_STATE_KEY, JSON.stringify({ steps: { short: 'three' } }));
  const view = fixture('#short');
  const progress = steps(view, 'short');
  expect(view.controller.store.readStep('short')).toBeUndefined();
  await waitFor(() => expect(progress).toHaveBeenCalledTimes(2));
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({ progress: { kind: 'steps', step: 'one' } }));
  expect(view.controller.setProgress('short', { kind: 'steps', step: 'invalid' })).toBe(false);
  expect(view.controller.setProgress('short', { kind: 'steps', step: 'two' })).toBe(true);
  expect(history.state?.luaArcanaSection).toBeUndefined();
  view.controller.navigate('#last');
  view.controller.store.saveStep('short', 'three');
  history.back();
  await waitFor(() => expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'two' }, source: 'restore',
  })));
  expect(history.state?.luaArcanaSection.step).toBe('two');
  expect(view.controller.store.readStep('short')).toBe('two');
});

test('clears modern and legacy steps at a clean load and keeps unrelated section data', () => {
  sessionStorage.setItem(SECTION_STATE_KEY, JSON.stringify({
    steps: { short: 'three' }, rituais: { phase: 'cheia' }, tarot: { result: 'lua', lastCard: 'lua' },
  }));
  const view = fixture();
  const progress = steps(view, 'short');
  expect(view.controller.store.readStep('short')).toBeUndefined();
  expect(view.controller.store.readStep('rituais')).toBeUndefined();
  expect(JSON.parse(sessionStorage.getItem(SECTION_STATE_KEY)!)).toEqual({
    tarot: { result: 'lua', lastCard: 'lua' },
  });
  view.controller.navigate('#last');
  view.controller.navigate('#short');
  expect(progress).toHaveBeenLastCalledWith(expect.objectContaining({
    progress: { kind: 'steps', step: 'one' }, source: 'entry',
  }));
});

test('keeps saved steps on a load at an explicit local anchor', async () => {
  sessionStorage.setItem(SECTION_STATE_KEY, JSON.stringify({ steps: { tall: 'three' } }));
  const view = fixture('#inner');
  expect(view.controller.store.readStep('tall')).toBe('three');
  await waitFor(() => expect(view.selection).toHaveBeenCalledWith('inner'));
});
