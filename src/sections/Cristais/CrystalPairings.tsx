import { useState } from 'react';
import { combinacoes, incensoDoCristal } from '../../data/cristais';
import styles from './CrystalPairings.module.scss';

function CatalogLink({ incense }: { readonly incense: ReturnType<typeof incensoDoCristal> }) {
  if (!incense.produto) {
    return null;
  }

  if (incense.produto.emEstoque === false) {
    return <span>{incense.produto.nome} · Fora de estoque</span>;
  }
  return <a href={incense.produto.whatsappUrl}>{incense.produto.nome} no WhatsApp</a>;
}

function Pairing({
  index,
  pairing,
}: {
  readonly index: number;
  readonly pairing: (typeof combinacoes)[number];
}) {
  const [open, setOpen] = useState(index === 0);
  const id = 'cristais-combinacao-' + (index + 1);

  return (
    <div className={styles.item}>
      <h4>
        <button
          id={id + '-titulo'}
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen(!open)}
          className={styles.button}
        >
          {pairing.titulo}
          <span aria-hidden="true" className={styles.icon} />
        </button>
      </h4>
      <div className={styles.body} inert={!open} data-open={open}>
        <div id={id} className={styles.clip} aria-labelledby={id + '-titulo'}>
          <p>
            {pairing.texto} <CatalogLink incense={incensoDoCristal(pairing.incenso)} />
          </p>
        </div>
      </div>
    </div>
  );
}

export function CrystalPairings() {
  return (
    <div className={styles.pairings}>
      <h3>Como combinar cristal + incenso</h3>
      {combinacoes.map((pairing, index) => (
        <Pairing key={pairing.titulo} pairing={pairing} index={index} />
      ))}
    </div>
  );
}
