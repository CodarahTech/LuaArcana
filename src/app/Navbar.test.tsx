import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { Navbar } from './Navbar';

const motion = vi.hoisted(() => ({
  scrollTo: vi.fn(),
  refresh: vi.fn(),
  getAll: vi.fn(() => [] as Array<{
    trigger: Element;
    vars: { end?: string; scrub?: boolean | number; pin?: boolean | Element };
    end: number;
  }>),
}));
const navigate = vi.hoisted(() => vi.fn());

vi.mock('../hooks/sectionScrollConfig', () => ({ SECTION_SCROLL_ENABLED: false }));
vi.mock('../hooks/sectionScrollAccess', () => ({
  getSectionScroll: () => ({ navigate }),
}));

vi.mock('../hooks/startMotion', () => ({
  getLenis: () => ({ scrollTo: motion.scrollTo }),
  ScrollTrigger: { refresh: motion.refresh, getAll: motion.getAll },
}));

function Fixture() {
  return (
    <>
      <Navbar />
      <main id="topo">
        <section id="rituais" />
        <section id="catalogo" data-nav-offset="trigger-end" />
      </main>
    </>
  );
}

function stubBrowserMotion() {
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: false,
    addEventListener() {},
    removeEventListener() {},
  }));
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    queueMicrotask(() => callback(16));
    return 1;
  });
  document.documentElement.style.scrollPaddingTop = '104px';
}

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  navigate.mockReset();
  motion.scrollTo.mockReset();
  motion.refresh.mockReset();
  motion.getAll.mockReset();
  motion.getAll.mockReturnValue([]);
  stubBrowserMotion();
});

afterEach(() => {
  cleanup();
  document.documentElement.style.scrollPaddingTop = '';
  vi.unstubAllGlobals();
});

test('uses the navbar top offset for ordinary sections and updates the hash', async () => {
  const { container } = render(<Fixture />);
  const header = container.querySelector('header');
  const target = document.getElementById('rituais');
  expect(header).not.toBeNull();
  expect(target).not.toBeNull();
  vi.spyOn(header as HTMLElement, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 30, 1000, 48),
  );

  fireEvent.click(screen.getByRole('link', { name: 'Rituais' }));

  await waitFor(() => {
    expect(motion.scrollTo).toHaveBeenCalledWith(target, {
      offset: 10,
      duration: 1.2,
      lock: true,
    });
  });
  expect(window.location.hash).toBe('#rituais');
  expect(motion.refresh).toHaveBeenCalledOnce();
});

test('lands at the CTA scrub trigger end when the section exposes trigger-end', async () => {
  render(<Fixture />);
  const target = document.getElementById('catalogo');
  expect(target).not.toBeNull();
  motion.getAll.mockReturnValue([
    {
      trigger: target as HTMLElement,
      vars: { end: 'bottom bottom', scrub: true },
      end: 15432,
    },
  ]);

  fireEvent.click(screen.getByRole('link', { name: 'Catálogo' }));

  await waitFor(() => {
    expect(motion.scrollTo).toHaveBeenCalledWith(15432, { duration: 1.2, lock: true });
  });
  expect(window.location.hash).toBe('#catalogo');
});

test('closes the compact drawer before dispatching the Catálogo navigation', () => {
  vi.stubGlobal('matchMedia', (media: string) => ({
    media,
    matches: media === '(max-width: 900px)',
    addEventListener() {},
    removeEventListener() {},
  }));
  render(<Fixture />);
  fireEvent.click(screen.getByRole('button', { name: 'Menu' }));
  const toggle = screen.getByRole('button', { name: 'Fechar' });
  expect(toggle.getAttribute('aria-expanded')).toBe('true');
  navigate.mockImplementation(() => {
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    return true;
  });

  fireEvent.click(screen.getByRole('link', { name: 'Catálogo' }));

  expect(navigate).toHaveBeenCalledExactlyOnceWith('#catalogo');
  expect(motion.scrollTo).not.toHaveBeenCalled();
});

test('syncs the initial hash and popstate without adding history entries', async () => {
  window.history.replaceState(null, '', '/#rituais');
  const pushState = vi.spyOn(window.history, 'pushState');
  const { container } = render(<Fixture />);
  const header = container.querySelector('header');
  expect(header).not.toBeNull();
  vi.spyOn(header as HTMLElement, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 24, 1000, 48),
  );

  await waitFor(() => expect(motion.scrollTo).toHaveBeenCalledWith(
    document.getElementById('rituais'),
    { offset: 16, duration: 1.2, lock: true },
  ));

  motion.scrollTo.mockClear();
  motion.getAll.mockReturnValue([
    {
      trigger: document.getElementById('catalogo') as HTMLElement,
      vars: { end: 'bottom bottom', scrub: true },
      end: 15432,
    },
  ]);
  window.history.replaceState(null, '', '/#catalogo');
  window.dispatchEvent(new PopStateEvent('popstate'));

  await waitFor(() => expect(motion.scrollTo).toHaveBeenCalledWith(
    15432,
    { duration: 1.2, lock: true },
  ));
  expect(window.location.hash).toBe('#catalogo');
  expect(pushState).not.toHaveBeenCalled();
});
