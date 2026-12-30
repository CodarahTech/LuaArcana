import { useEffect, useRef, useState, type KeyboardEvent, type SyntheticEvent } from 'react';
import {
  mostraProdutoInteiro,
  textoAlternativo,
  vitrineAnchorId,
  type FotoCatalogo,
  type ProdutoVitrine,
} from './vitrineCatalog';
import styles from './ProductModal.module.scss';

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
      <span
        className={styles['media-fallback']}
        role="img"
        aria-label={`Foto indisponível de ${item.nome}`}
      >
        <FallbackIcon />
        <span className={styles['fallback-name']}>{item.nome}</span>
        <span className={styles['fallback-hint']}>Imagem indisponível</span>
      </span>
    );
  }
  let avif: string | undefined;
  let webp: string | undefined;
  if (loadPhoto) {
    avif = foto.avif;
    webp = foto.webp;
  }
  let imageClass = styles.image;
  if (mostraProdutoInteiro(item)) {
    imageClass += ` ${styles['image-inteira']}`;
  }
  if (item.emEstoque === false) {
    imageClass += ` ${styles['image-esgotada']}`;
  }
  return (
    <picture className={styles.picture}>
      <source srcSet={avif} type="image/avif" />
      <img
        className={imageClass}
        src={webp}
        alt={textoAlternativo(item)}
        width={item.dimensoes.largura}
        height={item.dimensoes.altura}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
      />
    </picture>
  );
}

function useProductDialog(trigger: HTMLButtonElement, dismiss: () => void) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const orderRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }

    let pressedBackdrop = false;
    function onPointerDown(event: PointerEvent) {
      pressedBackdrop = event.target === dialog;
    }
    function onBackdropClick(event: MouseEvent) {
      if (pressedBackdrop && event.target === dialog) {
        dismiss();
      }
      pressedBackdrop = false;
    }

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('click', onBackdropClick);
    dialog.showModal();
    closeRef.current?.focus({ preventScroll: true });
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('click', onBackdropClick);
      dialog.close();
      if (trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
    };
  }, [dismiss, trigger]);

  function onKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      dismiss();
    }
    if (event.key !== 'Tab') {
      return;
    }
    if (!orderRef.current) {
      event.preventDefault();
      closeRef.current?.focus();
    } else if (event.shiftKey && event.target === closeRef.current) {
      event.preventDefault();
      orderRef.current.focus();
    } else if (!event.shiftKey && event.target === orderRef.current) {
      event.preventDefault();
      closeRef.current?.focus();
    }
  }

  function onCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    dismiss();
  }

  return { dialogRef, closeRef, orderRef, onKeyDown, onCancel };
}

export function ProductModal({
  item,
  foto,
  trigger,
  dismiss,
}: {
  readonly item: ProdutoVitrine;
  readonly foto: FotoCatalogo | undefined;
  readonly trigger: HTMLButtonElement;
  readonly dismiss: () => void;
}) {
  const { dialogRef, closeRef, orderRef, onKeyDown, onCancel } = useProductDialog(trigger, dismiss);
  const titleId = `${vitrineAnchorId(item.slug)}-dialog-titulo`;
  const descriptionId = `${titleId}-descricao`;
  const details = item.detalhes?.join(' · ');
  let descriptionIds = descriptionId;
  let detailRow;
  if (details) {
    const detailsId = `${titleId}-detalhes`;
    descriptionIds += ` ${detailsId}`;
    detailRow = (
      <p id={detailsId} className={styles['dialog-details']}>
        {details}
      </p>
    );
  }
  let order = <p className={styles['dialog-stock']}>Fora de estoque</p>;
  if (item.emEstoque !== false) {
    order = (
      <a
        ref={orderRef}
        className={styles['dialog-cta']}
        href={item.whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
      >
        <WhatsAppIcon /> Pedir no WhatsApp
      </a>
    );
  }
  return (
    <dialog
      ref={dialogRef}
      className={styles['product-dialog']}
      aria-labelledby={titleId}
      aria-describedby={descriptionIds}
      data-section-scroll-native
      data-lenis-prevent
      onCancel={onCancel}
      onKeyDown={onKeyDown}
    >
      <div className={styles['dialog-panel']}>
        <button
          ref={closeRef}
          type="button"
          className={styles['dialog-close']}
          aria-label="Fechar detalhes"
          onClick={dismiss}
        >
          ×
        </button>
        <div className={styles['dialog-media']}>
          <ProductMedia key={foto?.webp} item={item} foto={foto} loadPhoto />
        </div>
        <div className={styles['dialog-content']}>
          <h2 id={titleId} className={styles['dialog-title']}>
            {item.nome}
          </h2>
          <p id={descriptionId} className={styles['dialog-description']}>
            {item.descricao}
          </p>
          {detailRow}
          <p className={styles['dialog-price']}>{item.preco}</p>
          {order}
        </div>
      </div>
    </dialog>
  );
}
