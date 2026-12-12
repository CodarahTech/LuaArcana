import { useState } from 'react';
import { cristais } from '../../data/cristais';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import { CrystalCave } from './CrystalCave';
import { CrystalTable } from './CrystalTable';
import { CrystalDetails } from './CrystalDetails';
import { CrystalPairings } from './CrystalPairings';
import styles from './Cristais.module.scss';

const adapter = { id: 'cristais' };

export function Cristais() {
  const { controller, mounted } = useSectionAdapter(adapter);
  const [selection, setSelection] = useState<{ owner: typeof controller; id: number }>();
  let selected = controller?.store.read('cristais')?.selection ?? 1;
  if (selection && selection.owner === controller) {
    selected = selection.id;
  }
  if (!cristais.some(({ n }) => n === selected)) {
    selected = 1;
  }
  const crystal = cristais.find(({ n }) => n === selected);
  if (!crystal) {
    return null;
  }

  function select(id: number) {
    controller?.store.save('cristais', { selection: id });
    setSelection({ owner: controller, id });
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
          <CrystalDetails crystal={crystal} mounted={mounted} />
        </div>
        <CrystalPairings />
      </CrystalCave>
    </section>
  );
}
