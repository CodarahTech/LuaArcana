import { useRef } from 'react';
import logoHorizontalClara from '../../../assets/logo/logo-horizontal-clara.svg';
import codaraArara from '../../assets/codara-arara.svg';
import { OrganicMoonRing } from '../../components/MoonRing/OrganicMoonRing';
import { useCtaMoonTier } from './ctaMoonTier';
import styles from './Cta.module.scss';

const WHATSAPP_URL = 'https://wa.me/556892627164';
const CATALOGO_URL = 'https://wa.me/c/556892627164';
const INSTAGRAM_URL = 'https://www.instagram.com/_luaarcana';
const INSTAGRAM_HANDLE = '@_luaarcana';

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
          <a
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Instagram ${INSTAGRAM_HANDLE}`}
          >
            <svg
              className={styles['ft-instagram-icon']}
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              focusable="false"
            >
              <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
            </svg>
            <span>{INSTAGRAM_HANDLE}</span>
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
        <a
          className={styles['ft-credit']}
          href="https://codaratech.com.br"
          target="_blank"
          rel="noopener"
        >
          <img
            src={codaraArara}
            alt=""
            className={styles['ft-credit-mark']}
            width={18}
            height={18}
          />
          <span>Desenvolvido por Codara Tech</span>
        </a>
      </div>
    </footer>
  );
}

export function Cta() {
  const ctaRef = useRef<HTMLElement>(null);
  const stickyRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const tier = useCtaMoonTier(ctaRef, stickyRef, titleRef);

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
        data-cta-quality={tier}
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
