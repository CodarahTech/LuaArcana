import { useEffect, useRef, useSyncExternalStore } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import logoHorizontalClara from '../../../assets/logo/logo-horizontal-clara.svg';
import { OrganicMoonRing } from '../../components/MoonRing/OrganicMoonRing';
import { getServerCtaTier, resolveCtaTier, subscribeCtaTier } from './ctaMoonTier';
import styles from './Cta.module.scss';

const WHATSAPP_URL = 'https://wa.me/556892627164';
const CATALOGO_URL = 'https://wa.me/c/556892627164';
const INSTAGRAM_URL = 'https://www.instagram.com/_luaarcana';
const INSTAGRAM_HANDLE = '@_luaarcana';

function setupCtaMotion(
  root: HTMLElement,
  moon: HTMLDivElement,
  ring: HTMLDivElement,
  content: HTMLDivElement,
  revealTargets: readonly HTMLElement[],
): () => void {
  if (root.getBoundingClientRect().height === 0) {
    return () => {};
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);

  const context = gsap.context(() => {
    const fadeTrigger = {
      trigger: root,
      start: 'bottom 96%',
      scrub: true,
      invalidateOnRefresh: true,
    };

    if (reduced) {
      gsap.to(content, {
        autoAlpha: 0,
        ease: 'none',
        scrollTrigger: { ...fadeTrigger, end: 'bottom 92%' },
      });
    } else {
      gsap.to(content, {
        autoAlpha: 0,
        y: () => window.innerHeight * 0.2,
        ease: 'none',
        scrollTrigger: { ...fadeTrigger, end: 'bottom 76%' },
      });
    }

    if (reduced) {
      return;
    }

    gsap.fromTo(
      moon,
      { yPercent: 62, scale: 0.8 },
      {
        yPercent: 4,
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom bottom', scrub: true },
      },
    );

    const ringSvg = ring.querySelector('svg');
    if (ringSvg) {
      gsap.to(ringSvg, {
        rotate: 120,
        ease: 'none',
        scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom bottom', scrub: true },
      });
    }

    gsap
      .timeline({
        scrollTrigger: { trigger: root, start: '35% bottom', end: '75% bottom', once: true },
      })
      .from(revealTargets, { y: 80, autoAlpha: 0, stagger: 0.2, ease: 'power3.out' });
  }, root);

  return () => context.revert();
}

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
        <p>© {new Date().getFullYear()} Lua Arcana · Incensos e Incensários</p>
      </div>
    </footer>
  );
}

export function Cta() {
  const ctaRef = useRef<HTMLElement>(null);
  const moonRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const tier = useSyncExternalStore(subscribeCtaTier, resolveCtaTier, getServerCtaTier);

  let moonClassName = styles.moon;
  if (tier !== 'alto') {
    moonClassName = `${styles.moon} ${styles['moon-simplified']}`;
  }

  useEffect(() => {
    const root = ctaRef.current;
    const moon = moonRef.current;
    const ring = ringRef.current;
    const content = contentRef.current;
    const title = titleRef.current;
    if (!root || !moon || !ring || !content || !title) {
      return;
    }
    return setupCtaMotion(root, moon, ring, content, [title]);
  }, []);

  return (
    <>
      <section
        id="catalogo"
        ref={ctaRef}
        className={styles.cta}
        aria-labelledby="catalogo-titulo"
        data-nav-offset="trigger-end"
      >
        <div className={styles.sticky}>
          <div className={styles.stars} aria-hidden="true" />
          <div ref={moonRef} className={moonClassName} data-cta-tier={tier} aria-hidden="true">
            <div className={styles['moon-halo']} />
            <div className={styles['moon-disk']} />
            <div ref={ringRef} className={styles['moon-ring']}>
              <OrganicMoonRing activeMoon={-1} />
            </div>
          </div>
          <div ref={contentRef} className={styles.content}>
            <h2 id="catalogo-titulo" ref={titleRef} className={styles.title}>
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
