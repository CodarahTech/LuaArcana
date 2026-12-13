import { useEffect, useMemo, useRef, useState } from 'react';
import { catalogo } from '../../data/catalogo.js';
import { CollectionLinks, ProductCard } from './VitrineParts';
import { VitrineErro } from './VitrineFallback';
import {
  CATALOGO_GERAL_URL,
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

const COMO_CHEGAR_URL =
  'https://www.google.com/maps/search/?api=1&query=Lua+Arcana+Via+Verde+Shopping+Rio+Branco';

function StoreIntro() {
  return (
    <div>
      <h2 id="produtos-titulo" className={styles.title}>
        Incensos para cada <em>intenção.</em>
      </h2>
      <p className={styles.intro}>
        Encontre incensos e incensários em Rio Branco na loja da Lua Arcana, no Via Verde
        Shopping. Lá também tem cristais. As vendas são só na cidade.
      </p>
      <div className={styles['store-links']}>
        <a
          className={styles.cta}
          href={CATALOGO_GERAL_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Catálogo no WhatsApp
        </a>
        <a
          className={styles.cta}
          href={COMO_CHEGAR_URL}
          target="_blank"
          rel="noopener noreferrer"
        >
          Como chegar
        </a>
      </div>
    </div>
  );
}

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
          <StoreIntro />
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
