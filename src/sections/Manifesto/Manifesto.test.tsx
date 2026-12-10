import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Manifesto } from './Manifesto';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('Manifesto', () => {
  it('renderiza a citação e os três contadores lunares com atributos data-count-to', () => {
    vi.stubGlobal('matchMedia', () => ({
      matches: true,
      addEventListener() {},
      removeEventListener() {},
    }));

    const { container } = render(<Manifesto />);

    const c4 = container.querySelector('[data-count-to="4"]');
    const c28 = container.querySelector('[data-count-to="28"]');
    const c100 = container.querySelector('[data-count-to="100"]');

    expect(c4?.textContent).toBe('4');
    expect(c28?.textContent).toBe('28');
    expect(c100?.textContent?.trim()).toBe('100%');
    expect(c100?.getAttribute('data-suffix')).toBe('%');

    expect(screen.getByText('fases, quatro rituais')).toBeTruthy();
    expect(screen.getByText('dias de um ciclo lunar')).toBeTruthy();
    expect(screen.getByText('feito à mão, com calma')).toBeTruthy();
  });
});
