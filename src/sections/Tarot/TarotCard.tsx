import { useState } from 'react';
import type { CartaTarot } from '../../data/cartas.ts';
import type { Tier } from '../../three/tiers';
import {
  getBackFallbackFile,
  getBackImageFile,
  getCardFaceMedia,
  useTarotAssetUrl,
} from './tarotData';
import styles from './Tarot.module.scss';

function CardFrontImage({ cardId, tier }: { readonly cardId: string; readonly tier: Tier }) {
  const [domFallback, setDomFallback] = useState(false);
  const media = getCardFaceMedia(cardId, tier, domFallback);
  const src = useTarotAssetUrl(media.relativeFile);

  if (!src) {
    return null;
  }

  if (media.kind === 'dom') {
    return (
      <img className={styles['card-img']} src={src} alt="" decoding="async" draggable={false} />
    );
  }

  return (
    <img
      className={styles.sprite}
      src={src}
      alt=""
      decoding="async"
      draggable={false}
      style={{
        width: `${media.widthPct}%`,
        height: `${media.heightPct}%`,
        left: `${media.leftPct}%`,
        top: `${media.topPct}%`,
      }}
      onError={() => {
        if (media.fallbackFile) {
          setDomFallback(true);
        }
      }}
    />
  );
}

function CardBackImage({ tier }: { readonly tier: Tier }) {
  const [svgFallback, setSvgFallback] = useState(false);
  let targetFile = getBackImageFile(tier);
  if (svgFallback) {
    targetFile = getBackFallbackFile();
  }
  const src = useTarotAssetUrl(targetFile);

  if (!src) {
    return null;
  }

  return (
    <img
      className={styles['card-img']}
      src={src}
      alt=""
      decoding="async"
      draggable={false}
      onError={() => {
        if (!svgFallback) {
          setSvgFallback(true);
        }
      }}
    />
  );
}

export interface TarotCardProps {
  readonly slotIndex: number;
  readonly carta: CartaTarot;
  readonly tier: Tier;
  readonly hydrated: boolean;
  readonly disabled: boolean;
  readonly isChosen: boolean;
  readonly onSelect: (slotIndex: number) => void;
}

export function TarotCard({
  slotIndex,
  carta,
  tier,
  hydrated,
  disabled,
  isChosen,
  onSelect,
}: TarotCardProps) {
  let cardClass = styles.card;
  if (isChosen) {
    cardClass = `${styles.card} ${styles.chosen}`;
  }

  let label = `Tirar carta ${slotIndex + 1}`;
  if (isChosen) {
    label = carta.descricaoAcessivel;
  }

  let frontFace: React.ReactNode = null;
  let backFace: React.ReactNode = null;
  if (hydrated) {
    frontFace = <CardFrontImage key={`${carta.id}-${tier}`} cardId={carta.id} tier={tier} />;
    backFace = <CardBackImage key={tier} tier={tier} />;
  }

  return (
    <button
      type="button"
      className={cardClass}
      data-tarot-card
      data-card-id={carta.id}
      disabled={disabled}
      aria-label={label}
      onClick={() => onSelect(slotIndex)}
    >
      <span className={styles.inner} data-tarot-inner aria-hidden="true">
        <span className={`${styles.face} ${styles['face-front']}`}>{frontFace}</span>
        <span className={`${styles.face} ${styles['face-back']}`}>{backFace}</span>
      </span>
    </button>
  );
}
