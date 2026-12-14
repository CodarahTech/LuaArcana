import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type RefObject } from 'react';
import { getAmbient } from '../../app/audio';
import { markLoaderExited } from '../../app/quality';
import { notifyHeroReveal, requestHeroGyro } from '../../three/hero/heroBridge';
import { OrganicMoonRing } from './OrganicMoonRing';
import { playExitTimeline, startIntroTimeline } from './loaderMotion';
import styles from './Loader.module.scss';

function subscribeNoop(): () => void {
  return () => {};
}

function getClientShouldShow(): boolean {
  const params = new URLSearchParams(window.location.search);
  return !params.has('direto');
}

function getServerShouldShow(): boolean {
  return false;
}

interface LoaderStageProps {
  readonly disabled: boolean;
  readonly onEnter: (withSound: boolean) => void;
}

function LoaderStage({ disabled, onEnter }: LoaderStageProps) {
  return (
    <div className={styles.stage}>
      <div data-loader-ring className={styles.ring}>
        <OrganicMoonRing gradient strokeScale={1.1} />
      </div>
      <div className={styles.content}>
        <p className={styles.label}>Som ambiente opcional</p>
        <div data-loader-enter className={styles.enter}>
          <button
            type="button"
            className={styles['btn-enter']}
            data-magnetic
            disabled={disabled}
            onClick={() => onEnter(true)}
          >
            <span className={styles.icon} aria-hidden="true">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span>Entrar com som</span>
          </button>
          <span className={styles.or} aria-hidden="true">
            ou
          </span>
          <button
            type="button"
            className={`${styles['btn-enter']} ${styles['btn-enter-ghost']}`}
            data-magnetic
            disabled={disabled}
            onClick={() => onEnter(false)}
          >
            Entrar em silêncio
          </button>
        </div>
      </div>
    </div>
  );
}

function SoundToggle({
  playing,
  onToggle,
}: {
  readonly playing: boolean;
  readonly onToggle: () => void;
}) {
  return (
    <button
      type="button"
      className={styles['sound-toggle']}
      aria-label="Ativar som ambiente"
      aria-pressed={playing}
      title="Ativar som ambiente"
      onClick={onToggle}
    >
      <span className={styles['toggle-ring']} aria-hidden="true">
        <OrganicMoonRing gradient strokeScale={1.2} />
      </span>
    </button>
  );
}

function observeHeroExit(onLeaveHero: () => void): () => void {
  const hero = document.getElementById('hero');
  if (!hero || typeof IntersectionObserver !== 'function') {
    return () => {};
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting && entry.boundingClientRect.bottom <= 0) {
          onLeaveHero();
        }
      }
    },
    { threshold: 0 },
  );
  observer.observe(hero);
  return () => observer.disconnect();
}

function useLoaderLifecycle(
  showPanel: boolean,
  rootRef: RefObject<HTMLElement | null>,
  exitCleanupRef: RefObject<(() => void) | null>,
  onCollapse: () => void,
) {
  useEffect(() => {
    if (!getClientShouldShow()) {
      markLoaderExited();
    }
  }, []);

  useEffect(() => {
    if (!showPanel || !rootRef.current) {
      return;
    }
    return startIntroTimeline(rootRef.current, () => {});
  }, [showPanel, rootRef]);

  useEffect(() => {
    if (!showPanel) {
      return;
    }
    return observeHeroExit(() => {
      onCollapse();
      markLoaderExited();
    });
  }, [showPanel, onCollapse]);

  useEffect(() => {
    return () => {
      exitCleanupRef.current?.();
      exitCleanupRef.current = null;
    };
  }, [exitCleanupRef]);
}

export function Loader() {
  const shouldShowInitial = useSyncExternalStore(
    subscribeNoop,
    getClientShouldShow,
    getServerShouldShow,
  );
  const [dismissed, setDismissed] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [entering, setEntering] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const exitCleanupRef = useRef<(() => void) | null>(null);

  const showPanel = shouldShowInitial && !dismissed && !collapsed;
  const showToggle = shouldShowInitial && (dismissed || collapsed);
  const handleCollapse = useCallback(() => setCollapsed(true), []);

  useLoaderLifecycle(showPanel, rootRef, exitCleanupRef, handleCollapse);

  function handleEnter(withSound: boolean) {
    if (entering) {
      return;
    }
    setEntering(true);
    if (withSound) {
      setSoundOn(true);
      void getAmbient().play();
    }
    requestHeroGyro();
    if (!rootRef.current) {
      notifyHeroReveal();
      setDismissed(true);
      markLoaderExited();
      return;
    }
    exitCleanupRef.current?.();
    exitCleanupRef.current = playExitTimeline(
      rootRef.current,
      () => {
        exitCleanupRef.current = null;
        setDismissed(true);
        markLoaderExited();
      },
      notifyHeroReveal,
    );
  }

  function handleToggleSound() {
    const ambient = getAmbient();
    if (soundOn) {
      ambient.pause();
      setSoundOn(false);
      return;
    }
    setSoundOn(true);
    void ambient.play();
  }

  if (showToggle) {
    return <SoundToggle playing={soundOn} onToggle={handleToggleSound} />;
  }

  if (!showPanel) {
    return null;
  }

  return (
    <aside id="loader" ref={rootRef} className={styles.loader} aria-label="Entrada da Lua Arcana">
      <LoaderStage disabled={entering} onEnter={handleEnter} />
    </aside>
  );
}
