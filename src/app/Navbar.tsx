import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import logoHorizontalClara from '../../assets/logo/logo-horizontal-clara.svg';
import { getAmbient } from './audio';
import { SECTION_SCROLL_ENABLED } from '../hooks/sectionScrollConfig';
import { getSectionScroll } from '../hooks/sectionScrollAccess';
import styles from './Navbar.module.scss';

const links = [
  ['#rituais', 'Rituais'],
  ['#produtos', 'Produtos'],
  ['#tarot', 'Tarot'],
  ['#cristais', 'Cristais'],
] as const;

const COMPACT_QUERY = '(max-width: 900px)';
const NAVBAR_GAP = 16;

function waitForFrame(): Promise<void> {
  return new Promise((resolve) => {
    requestAnimationFrame(() => resolve());
  });
}

function scrollInstantly(target: HTMLElement, header: HTMLElement) {
  let top = target.getBoundingClientRect().top + window.scrollY;
  if (target.dataset.navOffset === 'trigger-end') {
    top = target.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
  } else {
    const offset = header.getBoundingClientRect().bottom + NAVBAR_GAP;
    top -= offset;
  }
  window.scrollTo({ top, behavior: 'instant' });
}

async function scrollToSection(target: HTMLElement, header: HTMLElement): Promise<void> {
  await waitForFrame();
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) {
    scrollInstantly(target, header);
    return;
  }

  const { getLenis, ScrollTrigger } = await import('../hooks/startMotion');
  ScrollTrigger.refresh();
  const lenis = getLenis();
  let sectionRestingPosition: number | null = null;
  for (const trigger of ScrollTrigger.getAll()) {
    if (trigger.trigger !== target) {
      continue;
    }
    if (target.dataset.navOffset === 'trigger-end') {
      if (trigger.vars.end === 'bottom bottom' && trigger.vars.scrub) {
        sectionRestingPosition = trigger.end;
        break;
      }
      continue;
    }
    if (trigger.vars.pin || trigger.vars.scrub) {
      if (sectionRestingPosition === null || trigger.end > sectionRestingPosition) {
        sectionRestingPosition = trigger.end;
      }
    }
  }
  if (target.dataset.navOffset === 'trigger-end' && sectionRestingPosition === null) {
    sectionRestingPosition = target.getBoundingClientRect().bottom + window.scrollY - window.innerHeight;
  }
  if (!lenis) {
    scrollInstantly(target, header);
    return;
  }
  if (sectionRestingPosition !== null) {
    lenis.scrollTo(sectionRestingPosition, { duration: 1.2, lock: true });
    return;
  }

  let scrollPadding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  if (Number.isNaN(scrollPadding)) {
    scrollPadding = 0;
  }
  const offset = scrollPadding - header.getBoundingClientRect().bottom - NAVBAR_GAP;
  lenis.scrollTo(target, { offset, duration: 1.2, lock: true });
}

function useDrawer(toggle: React.RefObject<HTMLButtonElement | null>) {
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(COMPACT_QUERY);
    function sync() {
      setCompact(query.matches);
      setOpen(false);
    }
    sync();
    query.addEventListener('change', sync);
    return () => query.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    if (!open) {
      return;
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open, toggle]);

  return { open, setOpen, compact };
}

function useSound() {
  const [on, setOn] = useState(() => getAmbient().playing);

  useEffect(() => {
    const ambient = getAmbient();
    const timer = window.setInterval(() => setOn(ambient.playing), 400);
    return () => window.clearInterval(timer);
  }, []);

  function toggleSound() {
    const ambient = getAmbient();
    if (ambient.playing) {
      ambient.pause();
      setOn(false);
      return;
    }
    void ambient.play();
    setOn(true);
  }

  return { on, toggleSound };
}

function SoundButton({ on, onClick }: { readonly on: boolean; readonly onClick: () => void }) {
  let label = 'Ligar som';
  if (on) {
    label = 'Desligar som';
  }
  return (
    <button
      type="button"
      className={styles.sound}
      aria-pressed={on}
      aria-label={label}
      onClick={onClick}
    >
      <span className={styles.bars} aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
        <i />
      </span>
    </button>
  );
}

function useHistoryNavigation(
  header: React.RefObject<HTMLElement | null>,
  setOpen: (open: boolean) => void,
) {
  useEffect(() => {
    if (SECTION_SCROLL_ENABLED) {
      return;
    }
    const previousRestoration = window.history.scrollRestoration;
    window.history.scrollRestoration = 'manual';
    let initialFrame = 0;

    function scrollToHistoryTarget() {
      const targetId = window.location.hash.slice(1) || 'topo';
      const target = document.getElementById(targetId) ?? document.getElementById('topo');
      const currentHeader = header.current;
      if (!target || !currentHeader) {
        return;
      }
      setOpen(false);
      void scrollToSection(target, currentHeader);
    }

    window.addEventListener('popstate', scrollToHistoryTarget);
    if (window.location.hash) {
      initialFrame = window.requestAnimationFrame(scrollToHistoryTarget);
    }

    return () => {
      if (initialFrame !== 0) {
        window.cancelAnimationFrame(initialFrame);
      }
      window.removeEventListener('popstate', scrollToHistoryTarget);
      window.history.scrollRestoration = previousRestoration;
    };
  }, [header, setOpen]);
}

export function Navbar() {
  const header = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  const { open, setOpen, compact } = useDrawer(toggle);
  const { on, toggleSound } = useSound();
  useHistoryNavigation(header, setOpen);

  function onAnchor(event: MouseEvent<HTMLAnchorElement>) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    const hash = event.currentTarget.hash;
    const target = document.getElementById(hash.slice(1));
    const headerElement = header.current;
    if (!target || !headerElement) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (open) {
      flushSync(() => setOpen(false));
    }
    if (getSectionScroll()?.navigate(hash)) {
      return;
    }
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    if (window.location.hash !== hash) {
      window.history.pushState(null, '', hash);
    }
    void scrollToSection(target, headerElement);
  }

  function onToggle() {
    const next = !open;
    setOpen(next);
    if (next) {
      window.requestAnimationFrame(() =>
        menu.current?.querySelector('a')?.focus({ preventScroll: true }),
      );
    }
  }

  let toggleLabel = 'Menu';
  if (open) {
    toggleLabel = 'Fechar';
  }

  return (
    <header ref={header} className={styles.header} data-open={open}>
      <a className={styles.logo} href="#topo" aria-label="Lua Arcana, voltar ao topo" onClick={onAnchor}>
        <img src={logoHorizontalClara} alt="" width="160" height="39" />
      </a>
      <nav ref={menu} id="menu-principal" className={styles.links} aria-label="Principal" inert={compact && !open}>
        {links.map(([href, label]) => <a key={href} href={href} onClick={onAnchor}>{label}</a>)}
        <a className={styles.catalogo} href="#catalogo" onClick={onAnchor}>Catálogo</a>
      </nav>
      <SoundButton on={on} onClick={toggleSound} />
      <button ref={toggle} type="button" className={styles.burger} aria-expanded={open} aria-controls="menu-principal" onClick={onToggle}>
        {toggleLabel}
      </button>
    </header>
  );
}
