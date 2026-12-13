import { useLayoutEffect, useRef, type RefObject, useSyncExternalStore } from 'react';
import logoHorizontalClara from '../../../assets/logo/logo-horizontal-clara.svg';
import { OrganicMoonRing } from '../../components/MoonRing/OrganicMoonRing';
import { getServerCtaTier, resolveCtaTier, subscribeCtaTier } from './ctaMoonTier';
import styles from './Cta.module.scss';

const WHATSAPP_URL = 'https://wa.me/556892627164';
const CATALOGO_URL = 'https://wa.me/c/556892627164';
const INSTAGRAM_URL = 'https://www.instagram.com/_luaarcana';
const INSTAGRAM_HANDLE = '@_luaarcana';
const MOON_SWEEP_END = 0.9;
// The settled disk radius is 38% of the moon width and its center sits 4% lower.
const CENTERED_DISK_RADIUS = 0.34;

function CtaFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles['ft-top']}>
        <img
          src={logoHorizontalClara}
          alt="Lua Arcana · Incensos e Incensários"
          className={styles['ft-logo']}
        />
        <nav className={styles['ft-links']} aria-label="Links institucionais">
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            Instagram <span>{INSTAGRAM_HANDLE}</span>
          </a>
          <a href={CATALOGO_URL} target="_blank" rel="noopener noreferrer">
            Catálogo
          </a>
          <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer">
            WhatsApp
          </a>
        </nav>
      </div>
      <div className={styles['ft-bottom']}>
        <p>
          <em>Feito sob a luz da lua.</em>
        </p>
        <p>© {new Date().getFullYear()} Lua Arcana · Loja no Via Verde Shopping, Rio Branco (AC)</p>
      </div>
    </footer>
  );
}

function useCtaSweep(
  ctaRef: RefObject<HTMLElement | null>,
  stickyRef: RefObject<HTMLDivElement | null>,
  titleRef: RefObject<HTMLHeadingElement | null>,
) {
  useLayoutEffect(() => {
    const section = ctaRef.current;
    const sticky = stickyRef.current;
    const title = titleRef.current;
    if (!section || !sticky || !title) {
      return;
    }
    let latched = false;
    const clearReveal = () => section.removeAttribute('data-cta-reveal');
    const update = () => {
      if (latched) {
        section.style.setProperty('--cta-reading', '1');
        section.removeAttribute('data-cta-sweeping');
        return;
      }
      const viewportHeight = Math.max(sticky.offsetHeight, window.innerHeight);
      const distance = Math.max(1, section.offsetHeight - viewportHeight) * MOON_SWEEP_END;
      const fraction = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / distance));
      const sweeping = fraction < 1;
      if (!sweeping) {
        latched = true;
        section.style.setProperty('--cta-reading', '1');
        const wasSweeping = section.hasAttribute('data-cta-sweeping');
        section.removeAttribute('data-cta-sweeping');
        if (wasSweeping && !section.matches(':focus-within')) {
          section.setAttribute('data-cta-reveal', '');
        }
        return;
      }
      section.style.setProperty('--cta-reading', String(fraction));
      section.setAttribute('data-cta-sweeping', '');
      clearReveal();
    };
    const syncSize = () => {
      const stage = sticky.getBoundingClientRect();
      const heading = title.getBoundingClientRect();
      const centerX = stage.left + stage.width / 2;
      const centerY = stage.top + stage.height / 2;
      let safeRadius = 0;
      for (const word of title.querySelectorAll('span')) {
        const left = heading.left + word.offsetLeft;
        const top = heading.top + word.offsetTop;
        const x = Math.max(Math.abs(left - centerX), Math.abs(left + word.offsetWidth - centerX));
        const y = Math.max(
          Math.abs(top - word.offsetHeight * 0.16 - centerY),
          Math.abs(top + word.offsetHeight - centerY),
        );
        safeRadius = Math.max(safeRadius, Math.hypot(x, y));
      }
      sticky.style.setProperty(
        '--cta-moon-min-size',
        String(Math.ceil((safeRadius + 8) / CENTERED_DISK_RADIUS)) + 'px',
      );
      update();
    };
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(syncSize);
      observer.observe(sticky);
      observer.observe(title);
    }
    section.addEventListener('focusin', clearReveal);
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', syncSize);
    syncSize();
    return () => {
      observer?.disconnect();
      section.removeEventListener('focusin', clearReveal);
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', syncSize);
    };
  }, [ctaRef, stickyRef, titleRef]);
}

export function Cta() {
  const ctaRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  useCtaSweep(ctaRef, stickyRef, titleRef);
  const tier = useSyncExternalStore(subscribeCtaTier, resolveCtaTier, getServerCtaTier);

  let moonClassName = styles.moon;
  if (tier !== 'alto') {
    moonClassName = `${styles.moon} ${styles['moon-simplified']}`;
  }

  return (
    <>
      <section
        id="catalogo"
        ref={ctaRef}
        className={styles.cta}
        aria-labelledby="catalogo-titulo"
        data-nav-offset="trigger-end"
        data-full-bleed
      >
        <div className={styles.sticky} ref={stickyRef}>
          <div className={styles.stars} aria-hidden="true" />
          <div className={moonClassName} data-cta-tier={tier} aria-hidden="true">
            <div className={styles['moon-halo']} />
            <div className={styles['moon-disk']} />
            <div className={styles['moon-ring']}>
              <OrganicMoonRing activeMoon={-1} />
            </div>
          </div>
          <div className={styles.content}>
            <h2 id="catalogo-titulo" className={styles.title} ref={titleRef}>
              <span>Sua</span>{' '}
              <span>próxima</span>{' '}
              <span>intenção</span>{' '}
              <em><span>começa</span>{' '}<span>aqui.</span></em>
            </h2>
            <div className={styles.actions}>
              <a
                className={`${styles.btn} ${styles['btn-solid']}`}
                data-magnetic
                href={CATALOGO_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver catálogo completo
              </a>
              <a
                className={styles.btn}
                data-magnetic
                href={WHATSAPP_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Falar no WhatsApp
              </a>
            </div>
          </div>
        </div>
      </section>
      <CtaFooter />
    </>
  );
}
