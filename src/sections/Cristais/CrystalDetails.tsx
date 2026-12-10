import { useRef, type CSSProperties } from 'react';
import { incensoDoCristal, type Cristal } from '../../data/cristais';
import { useThreeHost } from '../../hooks/useThreeHost';
import type { LoadScene } from '../../three/hostTypes';
import { useCrystalPreload } from './useCrystalPreload';
import styles from './Cristais.module.scss';

const loadScene: LoadScene = async () =>
  (await import('./createCrystalScene.ts')).createCrystalScene;

function CrystalViewer({ crystal }: { readonly crystal: Cristal }) {
  const host = useRef<HTMLDivElement>(null);
  useCrystalPreload(host, loadScene);
  useThreeHost(host, { load: loadScene });

  return (
    <div
      className={styles.preview}
      style={{ '--crystal-color': crystal.cor } as CSSProperties}
      data-forma={crystal.forma}
      aria-hidden="true"
    >
      <div className={styles.facets} />
      <div ref={host} data-crystal-viewer data-crystal={crystal.n} className={styles.host} />
    </div>
  );
}

export function CrystalDetails({ crystal }: { readonly crystal: Cristal }) {
  const incense = incensoDoCristal(crystal.incenso);
  return (
    <aside className={styles.aside} aria-label="Detalhes do cristal">
      <CrystalViewer crystal={crystal} />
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
