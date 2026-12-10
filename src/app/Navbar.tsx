import { useEffect, useRef, useState, type MouseEvent } from 'react';
import logoHorizontalClara from '../../assets/logo/logo-horizontal-clara.svg';
import { getAmbient } from './audio';
import styles from './Navbar.module.scss';

const links = [
  ['#rituais', 'Rituais'],
  ['#produtos', 'Produtos'],
  ['#tarot', 'Tarot'],
  ['#cristais', 'Cristais'],
] as const;

const COMPACT_QUERY = '(max-width: 900px)';
const SETTLE_FRAMES = 8;
const SETTLE_RETRIES = 4;

function anchorOffset(): number {
  const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  if (Number.isNaN(padding)) {
    return 0;
  }
  return padding;
}

/**
 * Seções fixadas (pin) e imagens preguiçosas mudam a altura da página durante a rolagem
 * suave. Depois que a rolagem para, mede o alvo de novo e corrige o que faltou.
 */
function settleOnTarget(target: HTMLElement) {
  let retries = 0;
  let last = -1;
  let stable = 0;

  function frame() {
    const current = window.scrollY;
    if (Math.abs(current - last) < 0.5) {
      stable += 1;
    } else {
      stable = 0;
    }
    last = current;
    if (stable < SETTLE_FRAMES) {
      requestAnimationFrame(frame);
      return;
    }
    const delta = target.getBoundingClientRect().top - anchorOffset();
    if (Math.abs(delta) > 2 && retries < SETTLE_RETRIES) {
      retries += 1;
      stable = 0;
      window.scrollTo({ top: current + delta, behavior: 'instant' });
      requestAnimationFrame(frame);
    }
  }

  requestAnimationFrame(frame);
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

export function Navbar() {
  const toggle = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLElement>(null);
  const { open, setOpen, compact } = useDrawer(toggle);
  const { on, toggleSound } = useSound();

  function onAnchor(event: MouseEvent<HTMLAnchorElement>) {
    const hash = event.currentTarget.getAttribute('href');
    let target: HTMLElement | null = null;
    if (hash) {
      target = document.querySelector<HTMLElement>(hash);
    }
    setOpen(false);
    if (target) {
      target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
      settleOnTarget(target);
    }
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
    <header className={styles.header} data-open={open}>
      <a className={styles.logo} href="#topo" aria-label="Lua Arcana, voltar ao topo">
        <img src={logoHorizontalClara} alt="" width="160" height="39" />
      </a>
      <nav
        ref={menu}
        id="menu-principal"
        className={styles.links}
        aria-label="Principal"
        inert={compact && !open}
      >
        {links.map(([href, label]) => (
          <a key={href} href={href} onClick={onAnchor}>
            {label}
          </a>
        ))}
        <a className={styles.catalogo} href="#catalogo" onClick={onAnchor}>
          Catálogo
        </a>
      </nav>
      <SoundButton on={on} onClick={toggleSound} />
      <button
        ref={toggle}
        type="button"
        className={styles.burger}
        aria-expanded={open}
        aria-controls="menu-principal"
        onClick={onToggle}
      >
        {toggleLabel}
      </button>
    </header>
  );
}
