import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { catalogo } from '../../data/catalogo.js';
import {
  AnchorMarkers,
  CollectionSelect,
  ProductDetailsList,
  ProductNamesList,
  StageItems,
} from './VitrineParts';
import { AccessibleCatalogList, VitrineErro } from './VitrineFallback';
import {
  defaultFotos,
  listarColecoes,
  obterMarcaDagua,
  organizarItensPorColecao,
  scrollToVitrineAnchor,
  type FotoCatalogo,
  type ProdutoVitrine,
  type VitrineProps,
} from './vitrineCatalog';
import { bindVitrineMotion } from './vitrineMotion';
import styles from './Vitrine.module.scss';

export type { FotoCatalogo, ProdutoVitrine, VitrineProps } from './vitrineCatalog';

function canPageScroll(): boolean {
  return document.documentElement.scrollHeight > window.innerHeight + 2;
}

function initialWatermark(itens: readonly ProdutoVitrine[]): string {
  const first = itens[0];
  if (first) {
    return obterMarcaDagua(first.colecao);
  }
  return '';
}

function useShowcaseMotion(
  rootRef: React.RefObject<HTMLElement | null>,
  itens: readonly ProdutoVitrine[],
  setActiveIndex: (idx: number) => void,
  setExitingIndex: React.Dispatch<React.SetStateAction<number>>,
  setWatermark: (text: string) => void,
) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || itens.length === 0) {
      return;
    }
    return bindVitrineMotion({
      root,
      hoverClass: styles['is-hover'] ?? '',
      watermarks: itens.map((item) => obterMarcaDagua(item.colecao)),
      onActiveChange: (nextIndex, prevIndex) => {
        setActiveIndex(nextIndex);
        if (prevIndex >= 0 && prevIndex !== nextIndex) {
          setExitingIndex(prevIndex);
        }
      },
      onWatermarkChange: setWatermark,
      onExitComplete: (exited) => {
        setExitingIndex((curr) => {
          if (curr === exited) {
            return -1;
          }
          return curr;
        });
      },
    });
  }, [itens, rootRef, setActiveIndex, setExitingIndex, setWatermark]);
}

function ShowcaseSection({
  itens,
  fotos,
}: {
  readonly itens: readonly ProdutoVitrine[];
  readonly fotos: Readonly<Record<string, FotoCatalogo>>;
}) {
  const colecoes = useMemo(() => listarColecoes(itens), [itens]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [exitingIndex, setExitingIndex] = useState(-1);
  const [watermark, setWatermark] = useState(() => initialWatermark(itens));
  const rootRef = useRef<HTMLElement>(null);
  const anchorTriggerRef = useRef<HTMLAnchorElement>(null);
  useShowcaseMotion(rootRef, itens, setActiveIndex, setExitingIndex, setWatermark);

  const jumpToIndex = useCallback(
    (index: number) => {
      const target = itens[index];
      if (!target) {
        return;
      }
      scrollToVitrineAnchor(anchorTriggerRef.current, target.slug);
      if (!canPageScroll()) {
        setActiveIndex(index);
        setExitingIndex(-1);
        setWatermark(obterMarcaDagua(target.colecao));
      }
    },
    [itens],
  );

  const handleSelect = useCallback(
    (collectionId: string) => {
      const found = colecoes.find((c) => c.id === collectionId);
      if (found) {
        jumpToIndex(found.primeiroIndice);
      }
    },
    [colecoes, jumpToIndex],
  );

  const safeActive = Math.min(itens.length - 1, Math.max(0, activeIndex));
  const activeCollection = itens[safeActive]?.colecao ?? colecoes[0]?.id ?? '';

  return (
    <section
      id="produtos"
      ref={rootRef}
      className={styles.vitrine}
      style={{ '--n': itens.length } as React.CSSProperties}
      aria-labelledby="produtos-titulo"
    >
      <AnchorMarkers itens={itens} anchorTriggerRef={anchorTriggerRef} />
      <div data-vt-sticky className={styles.sticky}>
        <div className={styles.word} aria-hidden="true">
          <span data-vt-word>{watermark}</span>
        </div>
        <header className={styles.head}>
          <h2 id="produtos-titulo" className={styles.title} data-reveal="lines">
            Incensos para cada <em>intenção.</em>
          </h2>
          <CollectionSelect
            colecoes={colecoes}
            activeCollection={activeCollection}
            onSelect={handleSelect}
          />
        </header>
        <div data-vt-stage className={styles.stage}>
          <canvas data-vt-puff className={styles.puff} aria-hidden="true" />
          <StageItems
            itens={itens}
            fotos={fotos}
            activeIndex={safeActive}
            exitingIndex={exitingIndex}
          />
        </div>
        <ProductNamesList itens={itens} activeIndex={safeActive} />
        <ProductDetailsList itens={itens} />
      </div>
      <AccessibleCatalogList itens={itens} onFocusItem={jumpToIndex} />
    </section>
  );
}

export function Vitrine({
  itens = catalogo,
  fotos = defaultFotos,
  erro = false,
}: VitrineProps = {}) {
  const orderedItens = useMemo(() => organizarItensPorColecao(itens), [itens]);
  if (erro || orderedItens.length === 0) {
    return <VitrineErro />;
  }
  return <ShowcaseSection itens={orderedItens} fotos={fotos} />;
}
