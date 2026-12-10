import { useEffect, useId, useRef, useState } from 'react';
import type { RefObject } from 'react';
import {
  vitrineAnchorId,
  type ColecaoVitrine,
  type FotoCatalogo,
  type ProdutoVitrine,
} from './vitrineCatalog';
import styles from './Vitrine.module.scss';

export function WhatsAppIcon() {
  return (
    <svg width={20} height={20} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.5 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
    </svg>
  );
}

function FallbackIcon() {
  return (
    <svg
      className={styles['fallback-icon']}
      width={36}
      height={36}
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="14" />
      <path d="M18 9v18M12 23c3-2 9-2 12 0" />
      <circle cx="18" cy="12" r="1.5" />
    </svg>
  );
}

export function ProductMedia({
  item,
  foto,
  decodeFull,
}: {
  readonly item: ProdutoVitrine;
  readonly foto: FotoCatalogo | undefined;
  readonly decodeFull: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const img = imgRef.current;
    if (decodeFull && img && img.complete && img.naturalWidth === 0) {
      setFailed(true);
    }
  }, [decodeFull, foto]);

  if (!decodeFull) {
    return null;
  }
  if (!foto || failed) {
    return (
      <div className={styles['media-fallback']} role="img" aria-label={`Foto indisponível de ${item.nome}`}>
        <FallbackIcon />
        <span className={styles['fallback-name']}>{item.nome}</span>
        <span className={styles['fallback-hint']}>Imagem indisponível</span>
      </div>
    );
  }
  return (
    <picture className={styles.picture}>
      <source srcSet={foto.avif} type="image/avif" />
      <img
        ref={imgRef}
        className={styles.image}
        src={foto.webp}
        alt={`Incenso ${item.nome} — ${item.linha} (${item.colecao})`}
        width={item.dimensoes.largura}
        height={item.dimensoes.altura}
        loading="eager"
        decoding="async"
        onError={() => setFailed(true)}
      />
    </picture>
  );
}

export function AnchorMarkers({
  itens,
  anchorTriggerRef,
}: {
  readonly itens: readonly ProdutoVitrine[];
  readonly anchorTriggerRef: RefObject<HTMLAnchorElement | null>;
}) {
  const total = itens.length;
  return (
    <>
      <div className={styles.anchors} aria-hidden="true">
        {itens.map((item, index) => (
          <span
            key={item.slug}
            id={vitrineAnchorId(item.slug)}
            className={styles.anchor}
            style={{ top: `calc((100% - 100vh) * ${(index + 0.5) / total})` }}
          />
        ))}
      </div>
      <a
        ref={anchorTriggerRef}
        href="#produtos"
        tabIndex={-1}
        aria-hidden="true"
        className={styles['anchor-trigger']}
        onClick={(event) => event.preventDefault()}
      >
        Ir para produto
      </a>
    </>
  );
}

export function StageItems({
  itens,
  fotos,
  activeIndex,
  exitingIndex,
}: {
  readonly itens: readonly ProdutoVitrine[];
  readonly fotos: Readonly<Record<string, FotoCatalogo>>;
  readonly activeIndex: number;
  readonly exitingIndex: number;
}) {
  return itens.map((item, index) => {
    const isActive = index === activeIndex;
    const isVisible = isActive || index === exitingIndex;
    let shadowEl = null;
    if (isActive) {
      shadowEl = <div className={styles.shadow} />;
    }
    return (
      <div key={item.slug} data-vt-item={index} className={styles.item}>
        <div data-vt-float={index} className={styles.float}>
          {shadowEl}
          <div data-vt-art={index} className={styles.art}>
            <ProductMedia item={item} foto={fotos[item.slug]} decodeFull={isVisible} />
          </div>
        </div>
      </div>
    );
  });
}

export function ProductNamesList({
  itens,
  activeIndex,
}: {
  readonly itens: readonly ProdutoVitrine[];
  readonly activeIndex: number;
}) {
  return (
    <div className={styles.meta}>
      <div className={styles.names}>
        {itens.map((item, index) => (
          <div
            key={item.slug}
            data-vt-name={index}
            className={styles['name-block']}
            aria-hidden={index !== activeIndex}
          >
            <h3 className={styles.name}>{item.nome}</h3>
            <p className={styles.linha}>{item.linha}</p>
            <p className={styles.price}>{item.preco}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProductDetailsList({ itens }: { readonly itens: readonly ProdutoVitrine[] }) {
  return (
    <div className={styles.info}>
      {itens.map((item, index) => (
        <div key={item.slug} data-vt-detail={index} className={styles.detail}>
          <Description text={item.descricao} />
          <a
            className={styles.cta}
            data-magnetic
            href={item.whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Pedir ${item.nome} (${item.linha}, ${item.preco}) no WhatsApp`}
          >
            <WhatsAppIcon />
            <span>Pedir no WhatsApp</span>
          </a>
        </div>
      ))}
    </div>
  );
}

function Description({ text }: { readonly text: string }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const first = text.match(/^.*?[.!?](?:\s|$)/u)?.[0]?.trim() ?? text;
  let shown = first;
  let label = 'Ler mais';
  if (expanded) {
    shown = text;
    label = 'Ler menos';
  }
  return (
    <>
      <p id={id} className={styles.desc}>{shown}</p>
      <button type="button" className={styles['read-more']} aria-expanded={expanded}
        aria-controls={id} onClick={() => setExpanded(!expanded)}>{label}</button>
    </>
  );
}

export function CollectionChips({
  colecoes,
  activeCollection,
  onSelect,
}: {
  readonly colecoes: readonly ColecaoVitrine[];
  readonly activeCollection: string;
  readonly onSelect: (collectionId: string) => void;
}) {
  return (
    <div className={styles.chips} role="group" aria-label="Coleção dos produtos">
      {colecoes.map((colecao) => {
        const isActive = colecao.id === activeCollection;
        return (
          <button
            key={colecao.id}
            type="button"
            data-vt-chip
            className={styles.chip}
            aria-pressed={isActive}
            onClick={() => onSelect(colecao.id)}
          >
            {colecao.rotulo}
          </button>
        );
      })}
    </div>
  );
}
