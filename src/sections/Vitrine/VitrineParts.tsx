import { useId, useState } from 'react';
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
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.5 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z" />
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
  if (!decodeFull) {
    return null;
  }
  if (!foto || failed) {
    return (
      <div className={styles['media-fallback']} role="img" aria-label={`Foto indisponível de ${item.nome}`}>
        <span>{item.nome}</span>
      </div>
    );
  }
  return (
    <picture className={styles.picture}>
      <source srcSet={foto.avif} type="image/avif" />
      <img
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
    const isVisible = index === activeIndex || index === exitingIndex;
    return (
      <div key={item.slug} data-vt-item={index} className={styles.item}>
        <div data-vt-float={index} className={styles.float}>
          <div className={styles.shadow} />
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

export function CollectionSelect({
  colecoes,
  activeCollection,
  onSelect,
}: {
  readonly colecoes: readonly ColecaoVitrine[];
  readonly activeCollection: string;
  readonly onSelect: (collectionId: string) => void;
}) {
  const selectId = useId();
  return (
    <div className={styles.category}>
      <label className={styles['sr-only']} htmlFor={selectId}>
        Coleção dos produtos
      </label>
      <select
        id={selectId}
        data-vt-select
        value={activeCollection}
        onChange={(event) => onSelect(event.target.value)}
      >
        {colecoes.map((colecao) => (
          <option key={colecao.id} value={colecao.id}>
            {colecao.rotulo}
          </option>
        ))}
      </select>
    </div>
  );
}
