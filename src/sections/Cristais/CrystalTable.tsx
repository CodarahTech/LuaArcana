import type { CSSProperties, PointerEvent } from 'react';
import { cristais } from '../../data/cristais';
import styles from './CrystalTable.module.scss';

function trackLight(event: PointerEvent<HTMLButtonElement>) {
  if (event.pointerType !== 'mouse') {
    return;
  }
  const tile = event.currentTarget;
  tile.style.setProperty('--crystal-x', event.nativeEvent.offsetX + 'px');
  tile.style.setProperty('--crystal-y', event.nativeEvent.offsetY + 'px');
}

export function CrystalTable({
  selected,
  select,
}: {
  readonly selected: number;
  readonly select: (number: number) => void;
}) {
  return (
    <div className={styles.table} role="group" aria-label="Cristais">
      {cristais.map((crystal) => (
        <button
          key={crystal.n}
          className={styles.tile}
          style={{ '--crystal-color': crystal.cor } as CSSProperties}
          type="button"
          aria-pressed={selected === crystal.n}
          aria-controls="cristais-detalhes"
          onPointerEnter={(event) => {
            if (event.pointerType === 'mouse') {
              select(crystal.n);
            }
          }}
          onPointerMove={trackLight}
          onClick={() => select(crystal.n)}
        >
          <span className={styles.number} aria-hidden="true">
            {String(crystal.n).padStart(2, '0')}
          </span>
          <span className={styles.hardness} aria-label={crystal.dureza + ' Mohs'}>
            {crystal.dureza}
          </span>
          <span className={styles.symbol} aria-hidden="true">
            {crystal.simbolo}
          </span>
          <span className={styles.name}>{crystal.nome}</span>
          <span className={styles.energy}>{crystal.energia}</span>
        </button>
      ))}
    </div>
  );
}
