import { useState } from 'react';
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
  loadPhoto,
}: {
  readonly item: ProdutoVitrine;
  readonly foto: FotoCatalogo | undefined;
  readonly loadPhoto: boolean;
}) {
  const [failed, setFailed] = useState(false);
  if (!foto || failed) {
    return (
      <div
        className={styles['media-fallback']}
        role="img"
        aria-label={`Foto indisponível de ${item.nome}`}
      >
        <FallbackIcon />
        <span className={styles['fallback-name']}>{item.nome}</span>
        <span className={styles['fallback-hint']}>Imagem indisponível</span>
      </div>
    );
  }
  let avif: string | undefined;
  let webp: string | undefined;
  if (loadPhoto) {
    avif = foto.avif;
    webp = foto.webp;
  }
  return (
    <picture className={styles.picture}>
      <source srcSet={avif} type="image/avif" />
      <img
        className={styles.image}
        src={webp}
        alt={`Incenso ${item.nome} — ${item.linha} (${item.colecao})`}
        width={item.dimensoes.largura}
        height={item.dimensoes.altura}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    </picture>
  );
}

export function ProductCard({
  item,
  foto,
  loadPhoto,
  selected,
}: {
  readonly item: ProdutoVitrine;
  readonly foto: FotoCatalogo | undefined;
  readonly loadPhoto: boolean;
  readonly selected: boolean;
}) {
  const id = vitrineAnchorId(item.slug);
  return (
    <article id={id} data-slug={item.slug} data-vt-selected={selected} className={styles.card} aria-labelledby={`${id}-nome`}>
      <div data-vt-media className={styles.media}>
        <ProductMedia key={foto?.webp} item={item} foto={foto} loadPhoto={loadPhoto} />
      </div>
      <h4 id={`${id}-nome`} className={styles.name}>
        {item.nome}
      </h4>
      <p className={styles.meta}>
        <span>{item.linha}</span>
        <strong>{item.preco}</strong>
      </p>
      <a
        className={styles.cta}
        href={item.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Pedir ${item.nome} (${item.linha}, ${item.preco}) no WhatsApp`}
      >
        <WhatsAppIcon />
        <span>Pedir no WhatsApp</span>
      </a>
      <details className={styles.details}>
        <summary aria-label={`Ler mais sobre ${item.nome} (${item.linha})`}>Ler mais</summary>
        <p>{item.descricao}</p>
      </details>
    </article>
  );
}

export function CollectionLinks({ colecoes }: { readonly colecoes: readonly ColecaoVitrine[] }) {
  return (
    <nav className={styles.chips} aria-label="Coleção dos produtos">
      {colecoes.map(({ id, rotulo, itens }) => {
        const first = itens[0];
        if (!first) {
          return null;
        }
        return (
          <a key={id} className={styles.chip} href={`#${vitrineAnchorId(first.slug)}`}>
            {rotulo}
          </a>
        );
      })}
    </nav>
  );
}
