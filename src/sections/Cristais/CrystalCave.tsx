import { useEffect, useRef, type ReactNode } from 'react';
import { useQuality } from '../../app/quality';
import { bindCaveAtmosphere } from './caveAtmosphere';
import styles from './CrystalCave.module.scss';

const rays = [1, 2, 3, 4, 5] as const;

export function CrystalCave({ children }: { readonly children: ReactNode }) {
  const quality = useQuality();
  const atmosphere = useRef<HTMLDivElement>(null);
  const dust = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const layer = atmosphere.current;
    const canvas = dust.current;
    if (layer && canvas) {
      return bindCaveAtmosphere(layer, canvas, quality);
    }
  }, [quality]);

  return (
    <div className={styles.cave}>
      <div
        className={styles.atmosphere}
        ref={atmosphere}
        data-eclipse="phase"
        data-cave-quality={quality}
        aria-hidden="true"
      >
        <div className={styles.entry} />
        <div className={styles.rays}>
          {rays.map((ray) => (
            <i key={ray} />
          ))}
        </div>
        <canvas className={styles.dust} ref={dust} data-crystal-dust />
      </div>
      <div className={styles.content}>{children}</div>
    </div>
  );
}
