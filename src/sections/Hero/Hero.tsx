import { useRef, useSyncExternalStore, type RefObject } from 'react';
import hero640 from '../../assets/hero/hero-640.webp';
import hero1024 from '../../assets/hero/hero-1024.webp';
import hero1600 from '../../assets/hero/hero-1600.webp';
import heroPortrait390 from '../../assets/hero/hero-portrait-390.webp';
import heroPortrait780 from '../../assets/hero/hero-portrait-780.webp';
import { markHeroUnavailable, useQuality } from '../../app/quality';
import { moonPhaseToday } from '../../components/MoonPhase/moonPhaseToday';
import { OrganicMoonRing } from '../Loader/OrganicMoonRing';
import { useHeroAdapter } from './useHeroAdapter';
import { useThreeHost } from '../../hooks/useThreeHost';
import styles from './Hero.module.scss';

async function loadHeroScene() {
  const { createHeroScene } = await import('../../three/hero/createHeroScene');
  return createHeroScene;
}

function subscribeNoop(): () => void {
  return () => {};
}

function getClientMoonLabel(): string {
  return `Hoje no céu · ${moonPhaseToday().name}`;
}

function getServerMoonLabel(): string {
  return 'Hoje no céu';
}

function HeroPoster({ className }: { readonly className?: string }) {
  return (
    <picture className={className}>
      <source
        media="(orientation: portrait)"
        srcSet={`${heroPortrait390} 390w, ${heroPortrait780} 780w`}
        sizes="100vw"
      />
      <img
        className={styles.poster}
        src={hero1024}
        srcSet={`${hero640} 640w, ${hero1024} 1024w, ${hero1600} 1600w`}
        sizes="100vw"
        width={1600}
        height={900}
        fetchPriority="high"
        alt=""
      />
    </picture>
  );
}

function HeroScene({ hostRef }: { readonly hostRef: RefObject<HTMLDivElement | null> }) {
  useThreeHost(hostRef, {
    load: loadHeroScene,
    onFallback: markHeroUnavailable,
    allowTierOverride: false,
    renderWithReducedMotion: true,
  });
  return null;
}

export function Hero() {
  const quality = useQuality();
  const rootRef = useRef<HTMLElement>(null);
  const moonLabel = useSyncExternalStore(subscribeNoop, getClientMoonLabel, getServerMoonLabel);
  const hostRef = useRef<HTMLDivElement>(null);
  const { mounted } = useHeroAdapter(rootRef, hostRef);

  let sceneHost;
  if (mounted) {
    sceneHost = <HeroScene hostRef={hostRef} />;
  }

  return (
    <section
      id="hero"
      ref={rootRef}
      className={styles.hero}
      aria-labelledby="hero-titulo"
      data-hero-quality={quality}
      data-full-bleed
    >
      <div className={styles.sticky}>
        <div className={styles.backdrop}>
          <HeroPoster className={styles['poster-sea']} />
          <HeroPoster className={styles['poster-sky']} />
          <div ref={hostRef} className={styles['canvas-host']} aria-hidden="true" />
          {sceneHost}
          <div className={styles.vignette} aria-hidden="true" />
        </div>

        <div data-hero-content className={styles.content}>
          <p data-hero-eyebrow className={styles.eyebrow}>
            {moonLabel}
          </p>
          <h1
            id="hero-titulo"
            data-hero-title
            className={styles.title}
            aria-label="Lua Arcana · Incensos e incensários"
          >
            <span className={styles.word}>Lua</span>
            <span className={styles.gap} aria-hidden="true">
              {' '}
            </span>
            <span className={styles.word}>Arcana</span>
            <span data-hero-sub className={styles.sub}>
              Incensos e incensários
            </span>
          </h1>
          <p data-hero-phrase className={styles.phrase}>
            <em>Acenda uma intenção.</em>
          </p>
        </div>

        <p data-hero-caption className={styles.caption}>
          <em>A fumaça leva o que você não diz.</em>
        </p>

        <div data-hero-discover className={styles.discover}>
          <div className={styles['discover-ring']}>
            <OrganicMoonRing gradient strokeScale={2.6} />
          </div>
          <span>Role para descobrir</span>
        </div>

        <p data-hero-hint className={styles.hint}>
          Passe o cursor pela fumaça
        </p>

        <div data-hero-exit className={styles['exit-fade']} aria-hidden="true" />
      </div>
    </section>
  );
}
