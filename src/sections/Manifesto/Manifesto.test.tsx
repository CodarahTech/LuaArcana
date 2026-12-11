import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SectionAdapter, SectionProgressEvent } from '../../hooks/sectionRegistry';
import * as sectionAdapter from '../../hooks/useSectionAdapter';
import { Manifesto } from './Manifesto';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Manifesto', () => {
  it('renderiza a citação e os três contadores lunares com atributos data-count-to', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));

    const { container } = render(<Manifesto />);

    const c4 = container.querySelector('[data-stat-to="4"]');
    const c28 = container.querySelector('[data-stat-to="28"]');
    const c100 = container.querySelector('[data-stat-to="100"]');

    expect(c4?.textContent).toBe('4');
    expect(c28?.textContent).toBe('28');
    expect(c100?.textContent?.trim()).toBe('100%');
    expect(c100?.getAttribute('data-suffix')).toBe('%');

    expect(screen.getByText('fases, quatro rituais')).toBeTruthy();
    expect(screen.getByText('dias de um ciclo lunar')).toBeTruthy();
    expect(screen.getByText('feito à mão, com calma')).toBeTruthy();
  });

  it('revela os quartos em ordem e reverte os passos', () => {
    let registered: SectionAdapter | undefined;
    vi.spyOn(sectionAdapter, 'useSectionAdapter').mockImplementation((adapter) => {
      registered = adapter;
      return { controller: undefined, mounted: true, visible: false };
    });
    const { container } = render(<Manifesto />);
    const steps = registered?.progress?.ids;
    expect(steps).toEqual(['manifesto-intro', 'manifesto-1', 'manifesto-2', 'manifesto-3', 'manifesto-4']);
    expect(container.querySelectorAll('[data-manifesto-word="true"]')).toHaveLength(23);

    function publish(step: string, phase: SectionProgressEvent['phase'], direction: SectionProgressEvent['direction']) {
      act(() => {
        registered?.onProgress?.({
          progress: { kind: 'steps', step }, phase, direction, reducedMotion: false, source: 'gesture',
        });
      });
      return container.querySelectorAll('[data-manifesto-word="true"]').length;
    }
    expect(publish('manifesto-intro', 'prepare', 1)).toBe(0);
    expect([1, 2, 3, 4].map((step) => publish(`manifesto-${step}`, 'commit', 1))).toEqual([6, 12, 18, 23]);
    expect([3, 2, 1].map((step) => publish(`manifesto-${step}`, 'commit', -1))).toEqual([18, 12, 6]);
    expect(publish('manifesto-intro', 'commit', -1)).toBe(0);
  });
});
