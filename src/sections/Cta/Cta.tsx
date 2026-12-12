import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import logoHorizontalClara from '../../../assets/logo/logo-horizontal-clara.svg';
import { OrganicMoonRing } from '../../components/MoonRing/OrganicMoonRing';
import { getServerCtaTier, resolveCtaTier, subscribeCtaTier } from './ctaMoonTier';
import styles from './Cta.module.scss';

const WHATSAPP_URL = 'https://wa.me/556892627164';
const CATALOGO_URL = 'https://wa.me/c/556892627164';
const INSTAGRAM_URL = 'https://www.instagram.com/_luaarcana';
const INSTAGRAM_HANDLE = '@_luaarcana';
const GLOW_THRESHOLD = 0.05;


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

function useCtaGlow(titleRef: RefObject<HTMLHeadingElement | null>, ready: boolean) {
  const played = useRef(false);
  useEffect(() => {
    const title = titleRef.current;
    if (!title || !ready || played.current) {
      return;
    }
    played.current = true;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (preference.matches) {
      return;
    }

    const clearGlow = () => {
      title.removeAttribute('data-cta-glow');
      title.removeEventListener('animationend', clearGlow);
      preference.removeEventListener('change', clearGlow);
    };
    title.addEventListener('animationend', clearGlow);
    preference.addEventListener('change', clearGlow);
    title.setAttribute('data-cta-glow', '');
    return clearGlow;
  }, [ready, titleRef]);
}

export function Cta() {
  const ctaRef = useRef<HTMLElement>(null);
  const [arrived, setArrived] = useState(false);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const reachedGlowThreshold = useRef(false);
  useEffect(() => {
    const section = ctaRef.current;
    if (!section) {return;}
    const update = () => {
      const distance = Math.max(1, section.offsetHeight - window.innerHeight);
      const fraction = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / distance));
      section.style.setProperty('--cta-reading', String(fraction));
      if (!reachedGlowThreshold.current && fraction >= GLOW_THRESHOLD) {
        reachedGlowThreshold.current = true;
        setArrived(true);
      }
    };
    window.addEventListener('scroll', update, { passive: true });
    update();
    return () => window.removeEventListener('scroll', update);
  }, []);
  const tier = useSyncExternalStore(subscribeCtaTier, resolveCtaTier, getServerCtaTier);

  let moonClassName = styles.moon;
  if (tier !== 'alto') {
    moonClassName = `${styles.moon} ${styles['moon-simplified']}`;
  }

  useCtaGlow(titleRef, arrived);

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
        <div className={styles.sticky}>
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
              Sua próxima intenção <em>começa aqui.</em>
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
