import { useEffect, useMemo, useRef, useState } from 'react';
import { catalogo } from '../../data/catalogo.js';
import { CollectionLinks, ProductCard } from './VitrineParts';
import { VitrineErro } from './VitrineFallback';
import {
  defaultFotos,
  listarColecoes,
  type ColecaoVitrine,
  type FotoCatalogo,
  type VitrineProps,
} from './vitrineCatalog';
import { useVitrineAdapter } from './useVitrineAdapter';
import { bindVitrineMotion } from './vitrineMotion';
import styles from './Vitrine.module.scss';

export type { FotoCatalogo, ProdutoVitrine, VitrineProps } from './vitrineCatalog';

function ShowcaseSection({
  colecoes,
  fotos,
}: {
  readonly colecoes: readonly ColecaoVitrine[];
  readonly fotos: Readonly<Record<string, FotoCatalogo>>;
}) {
  const { mounted, selected } = useVitrineAdapter(colecoes);
  const rootRef = useRef<HTMLElement>(null);
  const [seen, setSeen] = useState<ReadonlySet<string>>(() => new Set());

  useEffect(() => {
    const root = rootRef.current;
    if (root && mounted) {
      return bindVitrineMotion(root, (slugs) => {
        setSeen((previous) => new Set([...previous, ...slugs]));
      });
    }
  }, [colecoes, mounted]);

  return (
    <section
      id="produtos"
      ref={rootRef}
      className={styles.vitrine}
      aria-labelledby="produtos-titulo"
    >
      <div className={styles.content}>
        <header className={styles.head}>
          <h2 id="produtos-titulo" className={styles.title}>
            Incensos para cada <em>intenção.</em>
          </h2>
          <CollectionLinks colecoes={colecoes} />
        </header>
        {colecoes.map((colecao, index) => (
          <section
            key={colecao.id}
            className={styles.collection}
            aria-labelledby={`vitrine-colecao-${index}`}
          >
            <h3 id={`vitrine-colecao-${index}`} className={styles['collection-name']}>
              {colecao.id}
            </h3>
            <div data-vt-grid className={styles.grid}>
              {colecao.itens.map((item) => (
                <ProductCard
                  key={item.slug}
                  item={item}
                  foto={fotos[item.slug]}
                  loadPhoto={mounted && seen.has(item.slug)}
                  selected={item.slug === selected}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
      <canvas data-vt-puff className={styles.puff} aria-hidden="true" />
    </section>
  );
}

export function Vitrine({
  itens = catalogo,
  fotos = defaultFotos,
  erro = false,
}: VitrineProps = {}) {
  const colecoes = useMemo(() => listarColecoes(itens), [itens]);
  if (erro || colecoes.length === 0) {
    return <VitrineErro />;
  }
  return <ShowcaseSection colecoes={colecoes} fotos={fotos} />;
}
