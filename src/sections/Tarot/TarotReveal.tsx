import type { RefObject } from 'react';
import type { CartaTarot } from '../../data/cartas.ts';
import { buildCardWhatsAppUrl, formatArcanaLabel, resolveCardIncense } from './tarotData';
import styles from './Tarot.module.scss';

export interface TarotRevealProps {
  readonly revealRef: RefObject<HTMLElement | null>;
  readonly cardNameRef: RefObject<HTMLHeadingElement | null>;
  readonly carta: CartaTarot | null;
  readonly revealed: boolean;
  readonly busy: boolean;
  readonly onRedraw: () => void;
}

function RevealDetails({
  carta,
  cardNameRef,
  busy,
  onRedraw,
}: {
  readonly carta: CartaTarot;
  readonly cardNameRef: RefObject<HTMLHeadingElement | null>;
  readonly busy: boolean;
  readonly onRedraw: () => void;
}) {
  const produto = resolveCardIncense(carta.incenso);
  let order = <small>Fora de estoque</small>;
  if (produto.emEstoque !== false) {
    order = (
      <a
        className={`${styles.btn} ${styles['btn-solid']}`}
        data-magnetic
        href={buildCardWhatsAppUrl(carta, produto)}
        target="_blank"
        rel="noopener noreferrer"
      >
        Quero esse ritual
      </a>
    );
  }

  return (
    <>
      <p className={styles.arcana}>{formatArcanaLabel(carta)}</p>
      <h3 ref={cardNameRef} tabIndex={-1} className={styles['card-name']}>
        {carta.nome}
      </h3>
      <p className={styles.msg}>{carta.mensagem}</p>
      <div className={styles.rec} data-incense-slug={produto.slug}>
        <span className={styles['rec-label']}>Incenso recomendado</span>
        <strong className={styles['rec-name']}>{produto.nome}</strong>
        <small className={styles['rec-meta']}>
          {produto.linha} · {produto.preco}
        </small>
      </div>
      <div className={styles.actions}>
        {order}
        <button type="button" className={styles.btn} data-magnetic disabled={busy} onClick={onRedraw}>
          Tirar outra
        </button>
      </div>
    </>
  );
}

export function TarotReveal({
  revealRef,
  cardNameRef,
  carta,
  revealed,
  busy,
  onRedraw,
}: TarotRevealProps) {
  let details: React.ReactNode = null;
  if (carta) {
    details = (
      <RevealDetails carta={carta} cardNameRef={cardNameRef} busy={busy} onRedraw={onRedraw} />
    );
  }

  return (
    <aside
      ref={revealRef}
      className={styles.reveal}
      aria-live="polite"
      aria-label="Carta sorteada"
      inert={!revealed}
    >
      {details}
    </aside>
  );
}
