import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useQuality } from '../../app/quality';
import { cristais, incensoDoCristal, type Cristal } from '../../data/cristais';
import { useThreeHost } from '../../hooks/useThreeHost';
import type { LoadScene } from '../../three/hostTypes';
import { useCrystalPreload } from './useCrystalPreload';
import styles from './Cristais.module.scss';

const loadScene: LoadScene = async () =>
  (await import('./createCrystalScene.ts')).createCrystalScene;

function spritePath(n: number): string {
  return `/cristais/cristal-${String(n).padStart(2, '0')}.webp`;
}

function usePreloadCrystalSprites(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const target = ref.current;
    if (!target || typeof IntersectionObserver !== 'function') {
      return;
    }
    let started = false;
    const warmAll = () => {
      if (started) {
        return;
      }
      started = true;
      for (const item of cristais) {
        const img = new Image();
        img.src = spritePath(item.n);
        if (typeof img.decode === 'function') {
          void img.decode().catch(() => {});
        }
      }
    };
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          observer.disconnect();
          warmAll();
        }
      },
      { rootMargin: '300px 0px' },
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [ref]);
}

function CrystalWebGL({ crystal }: { readonly crystal: Cristal }) {
  const host = useRef<HTMLDivElement>(null);
  useCrystalPreload(host, loadScene);
  useThreeHost(host, { load: loadScene });
  usePreloadCrystalSprites(host);
  return <div ref={host} data-crystal-viewer data-crystal={crystal.n} className={styles.host} />;
}

function CrystalViewer({
  crystal,
  mounted,
}: {
  readonly crystal: Cristal;
  readonly mounted: boolean;
}) {
  const quality = useQuality();
  const nextSrc = spritePath(crystal.n);
  const [shownSrc, setShownSrc] = useState(nextSrc);

  useEffect(() => {
    if (nextSrc === shownSrc) {
      return;
    }
    let cancelled = false;
    const loader = new Image();
    loader.src = nextSrc;
    const finish = () => {
      if (!cancelled) {
        setShownSrc(nextSrc);
      }
    };
    if (typeof loader.decode === 'function') {
      void loader.decode().then(finish, () => {
        // Keep the previously decoded sprite visible if loading or decoding fails.
      });
    } else {
      loader.onload = finish;
    }
    return () => {
      cancelled = true;
    };
  }, [nextSrc, shownSrc]);

  let viewer = null;
  if (mounted && quality === 'alto') {
    viewer = <CrystalWebGL crystal={crystal} />;
  }
  return (
    <div
      className={styles.preview}
      style={{ '--crystal-color': crystal.cor } as CSSProperties}
      data-forma={crystal.forma}
      data-crystal-quality={quality}
      aria-hidden="true"
    >
      <img
        className={styles.sprite}
        src={shownSrc}
        width={280}
        height={280}
        alt=""
        decoding="async"
      />
      {viewer}
    </div>
  );
}

export function CrystalDetails({
  crystal,
  mounted,
}: {
  readonly crystal: Cristal;
  readonly mounted: boolean;
}) {
  const incense = incensoDoCristal(crystal.incenso);
  return (
    <aside className={styles.aside} aria-label="Detalhes do cristal">
      <CrystalViewer crystal={crystal} mounted={mounted} />
      <div id="cristais-detalhes" className={styles.details} aria-live="polite" aria-atomic="true">
        <p className={styles.element} aria-hidden="true">
          {crystal.simbolo} <small>{String(crystal.n).padStart(2, '0')}</small>
        </p>
        <h3>{crystal.nome}</h3>
        <p className={styles.energy}>{crystal.energia}</p>
        <dl className={styles.facts}>
          <div>
            <dt>Chakra</dt>
            <dd>{crystal.chakra}</dd>
          </div>
          <div>
            <dt>Dureza</dt>
            <dd>{crystal.dureza} Mohs</dd>
          </div>
          <div>
            <dt>Com o incenso</dt>
            <dd>{incense.nome}</dd>
          </div>
        </dl>
      </div>
    </aside>
  );
}
