import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { getAmbient } from '../../app/audio';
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

export function Loader() {
  const shouldShowInitial = useSyncExternalStore(
    subscribeNoop,
    getClientShouldShow,
    getServerShouldShow,
  );
  const [dismissed, setDismissed] = useState(false);
  const [entering, setEntering] = useState(false);
  const rootRef = useRef<HTMLElement>(null);
  const exitCleanupRef = useRef<(() => void) | null>(null);

  const visible = shouldShowInitial && !dismissed;

  useEffect(() => {
    if (!visible || !rootRef.current) {
      return;
    }
    return startIntroTimeline(rootRef.current, () => {});
  }, [visible]);

  useEffect(() => {
    return () => {
      exitCleanupRef.current?.();
      exitCleanupRef.current = null;
    };
  }, []);

  function handleEnter(withSound: boolean) {
    if (entering) {
      return;
    }
    setEntering(true);
    if (withSound) {
      void getAmbient().play();
    }
    requestHeroGyro();
    if (!rootRef.current) {
      notifyHeroReveal();
      setDismissed(true);
      return;
    }
    exitCleanupRef.current?.();
    exitCleanupRef.current = playExitTimeline(
      rootRef.current,
      () => {
        exitCleanupRef.current = null;
        setDismissed(true);
      },
      notifyHeroReveal,
    );
  }

  if (!visible) {
    return null;
  }

  return (
    <aside id="loader" ref={rootRef} className={styles.loader} aria-label="Entrada da Lua Arcana">
      <LoaderStage disabled={entering} onEnter={handleEnter} />
    </aside>
  );
}
