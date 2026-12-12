import { useCallback, useState } from 'react';
import {
  vitrineAnchorId,
  type ColecaoVitrine,
  type FotoCatalogo,
  type ProdutoVitrine,
} from './vitrineCatalog';
import { ProductMedia, ProductModal, WhatsAppIcon } from './ProductModal';
import styles from './Vitrine.module.scss';

export { WhatsAppIcon };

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
  const [trigger, setTrigger] = useState<HTMLButtonElement | null>(null);
  const dismiss = useCallback(() => setTrigger(null), []);
  let modal;
  if (trigger) {
    modal = <ProductModal item={item} foto={foto} trigger={trigger} dismiss={dismiss} />;
  }
  return (
    <article id={id} data-slug={item.slug} data-vt-selected={selected} className={styles.card} aria-labelledby={`${id}-nome`}>
      <button
        type="button"
        className={styles.media}
        aria-haspopup="dialog"
        aria-label={`Ver detalhes de ${item.nome} (${item.linha})`}
        onClick={(event) => setTrigger(event.currentTarget)}
      >
        <ProductMedia key={foto?.webp} item={item} foto={foto} loadPhoto={loadPhoto} />
      </button>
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
      {modal}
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
