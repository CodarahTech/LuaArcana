import type { CartaTarot } from '../../data/cartas';
import styles from './Tarot.module.scss';

interface TarotCardProps {
  readonly slotIndex: number;
  readonly result: CartaTarot | null;
  readonly disabled: boolean;
  readonly onSelect: (slotIndex: number) => void;
}

export function TarotCard({ slotIndex, result, disabled, onSelect }: TarotCardProps) {
  let cardClass = styles.card;
  let label = `Tirar carta ${slotIndex + 1}`;
  if (result) {
    cardClass = `${styles.card} ${styles.chosen}`;
    label = result.descricaoAcessivel;
  }

  return (
    <button
      type="button"
      className={cardClass}
      data-tarot-card
      data-card-id={result?.id}
      disabled={disabled}
      aria-label={label}
      onClick={() => onSelect(slotIndex)}
    >
      <span className={styles.inner} data-tarot-inner aria-hidden="true">
        {/* The draw timeline owns the decoded image inside this face. */}
        <span className={`${styles.face} ${styles['face-front']}`} data-tarot-reveal-face />
        <span className={styles.face} />
      </span>
    </button>
  );
}
