import { useState } from 'react';
import { cristais } from '../../data/cristais';
import { CrystalCave } from './CrystalCave';
import { CrystalTable } from './CrystalTable';
import { CrystalDetails } from './CrystalDetails';
import { CrystalPairings } from './CrystalPairings';
import styles from './Cristais.module.scss';

export function Cristais() {
  const [selected, select] = useState(1);
  const crystal = cristais.find(({ n }) => n === selected);
  if (!crystal) {
    return null;
  }

  return (
    <section id="cristais" className={styles.section} aria-labelledby="cristais-titulo">
      <CrystalCave>
        <header className={styles.header}>
          <h2 id="cristais-titulo" data-reveal="lines">
            Tabela periódica <em>mística</em>
          </h2>
          <p data-reveal="fade">
            Pedra e fumaça trabalham juntas. Selecione um cristal para ver seus detalhes.
          </p>
        </header>
        <div className={styles.layout}>
          <CrystalTable selected={selected} select={select} />
          <CrystalDetails crystal={crystal} />
        </div>
        <CrystalPairings />
      </CrystalCave>
    </section>
  );
}
