import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import gsap from 'gsap';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { cartas } from '../../data/cartas.ts';
import { getSectionScroll, publishSectionScroll } from '../../hooks/sectionScrollAccess';
import { createSectionStore, SECTION_STATE_KEY } from '../../hooks/sectionScrollStore';
import { Cristais } from '../Cristais/Cristais';
import { Tarot } from './Tarot';

vi.mock('../../hooks/useThreeHost', () => ({ useThreeHost: vi.fn() }));
vi.mock('../Cristais/useCrystalPreload', () => ({ useCrystalPreload: vi.fn() }));
vi.mock('../Cristais/caveAtmosphere', () => ({ bindCaveAtmosphere: vi.fn() }));

function setup(activeId: string, store = createSectionStore()) {
  const listeners = new Set<() => void>();
  const snapshot = () => ({
    activeId,
    state: 'idle',
    mountedIds: ['tarot', 'cristais'],
    visibleIds: [activeId],
  });
  let current = snapshot();
  const controller = {
    getSnapshot: () => current,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    register: vi.fn(() => () => {}),
    store,
  };
  publishSectionScroll(controller as unknown as NonNullable<ReturnType<typeof getSectionScroll>>);
  return {
    controller,
    move(id: string) {
      act(() => {
        activeId = id;
        current = snapshot();
        for (const listener of listeners) {
          listener();
        }
      });
    },
  };
}

function Sections() {
  return (
    <main>
      <section id="hero" />
      <section id="produtos" />
      <Tarot />
      <Cristais />
      <section id="marquee" />
      <section id="catalogo" />
    </main>
  );
}

beforeEach(() => {
  vi.stubGlobal('matchMedia', (query: string) => ({
    matches: query.includes('prefers-reduced-motion'),
    addEventListener() {},
    removeEventListener() {},
    addListener() {},
    removeListener() {},
  }));
  Object.defineProperty(HTMLImageElement.prototype, 'decode', {
    value: vi.fn().mockResolvedValue(undefined),
    configurable: true,
  });
});

afterEach(() => {
  cleanup();
  publishSectionScroll();
  sessionStorage.removeItem(SECTION_STATE_KEY);
  gsap.globalTimeline.timeScale(1);
  Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
  vi.unstubAllGlobals();
});

test('saves a confirmed draw, cancels a pending redraw and restores the same result', async () => {
  const { controller, move } = setup('tarot');
  gsap.globalTimeline.timeScale(100);
  const view = render(<Sections />);
  fireEvent.click(screen.getByRole('button', { name: 'Tirar minha carta' }));
  const redraw = await screen.findByRole('button', { name: 'Tirar outra' });
  await waitFor(() => expect((redraw as HTMLButtonElement).disabled).toBe(false));
  const first = controller.store.read('tarot');
  expect(first?.result).toBeTruthy();
  expect(first?.lastCard).toBe(first?.result);

  gsap.globalTimeline.timeScale(1);
  fireEvent.click(redraw);
  move('hero');
  await waitFor(() =>
    expect(view.container.querySelector('[data-card-id]')?.getAttribute('data-card-id')).toBe(
      first?.result,
    ),
  );
  expect(controller.store.read('tarot')).toEqual(first);

  move('tarot');
  await waitFor(() => expect(screen.getByRole('button', { name: 'Tirar outra' })).toBeTruthy());
  expect(controller.store.read('tarot')).toEqual(first);

  view.unmount();
  setup('tarot', createSectionStore());
  const restored = render(<Sections />);
  await screen.findByRole('button', { name: 'Tirar outra' });
  expect(restored.container.querySelector('[data-card-id]')?.getAttribute('data-card-id')).toBe(
    first?.result,
  );
  expect(cartas.some(({ id }) => id === first?.result)).toBe(true);
});

test('restores a crystal selection with a static sprite beyond the immediate neighbours', async () => {
  const { controller, move } = setup('cristais');
  const view = render(<Sections />);
  const table = screen.getByRole('group', { name: 'Cristais' });
  fireEvent.click(within(table).getByRole('button', { name: /quartzo rosa/i }));
  expect(controller.store.read('cristais')).toEqual({ selection: 2 });
  expect(view.container.querySelector('[data-crystal-viewer]')?.getAttribute('data-crystal')).toBe(
    '2',
  );
  move('produtos');
  expect(view.container.querySelector('[data-crystal-viewer]')).toBeNull();
  const details = screen.getByRole('complementary', { name: 'Detalhes do cristal' });
  await waitFor(() =>
    expect(details.querySelector('img')?.getAttribute('src')).toBe('/cristais/cristal-02.webp'),
  );
  expect(within(details).getByRole('heading', { name: 'Quartzo Rosa' })).toBeTruthy();

  view.unmount();
  setup('cristais', createSectionStore());
  const restored = render(<Sections />);
  expect(
    restored.container.querySelector('[data-crystal-viewer]')?.getAttribute('data-crystal'),
  ).toBe('2');
});
