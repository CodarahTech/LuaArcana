import { cartas, tarotAtlasManifest, type CartaTarot } from '../../data/cartas.ts';
import { catalogo } from '../../data/catalogo.js';
import { initialTier, type Tier } from '../../three/tiers';

export type ProdutoTarot = (typeof catalogo)[number];

export const STAGE_CARD_COUNT = 11;

const CARD_INCENSE_MAP: Readonly<Record<string, string>> = {
  'salvia-branca': 'salvia-e-roma',
  'palo-santo': 'palo-santo',
  lavanda: 'sandalo-para-acalmar',
  olibano: 'noite-mistica',
  mirra: 'sandalo',
  arruda: 'sete-ervas',
};

const NAIPE_LABEL: Readonly<Record<string, string>> = {
  copas: 'Copas',
  ouros: 'Ouros',
  espadas: 'Espadas',
  paus: 'Paus',
};

const WHATSAPP_NUMBER = '556892627164';

const tarotAssetUrls = import.meta.glob<string>(
  '../../assets/generated/tarot/{verso-*.webp,verso.svg,dom/*.webp}',
  { eager: true, import: 'default', query: '?url' },
);

// O tarot só sugere incensos: incensários, baralhos e cristais ficam de fora.
export const INCENSOS_TAROT: readonly ProdutoTarot[] = catalogo.filter(
  (item) => item.categoria === 'incenso',
);

const CATALOGO_BY_SLUG: Readonly<Record<string, ProdutoTarot>> = Object.fromEntries(
  INCENSOS_TAROT.map((item) => [item.slug, item]),
);

function getTarotAssetUrl(relativeFile: string): string {
  return tarotAssetUrls[`../../assets/generated/tarot/${relativeFile}`] ?? '';
}

function readTierOverride(): Tier | undefined {
  if (!import.meta.env.DEV || typeof window === 'undefined') {
    return undefined;
  }
  const value = new URLSearchParams(window.location.search).get('tier');
  if (value === 'estatico' || value === 'moderado' || value === 'alto') {
    return value;
  }
  return undefined;
}

export function resolveTarotTier(): Tier {
  if (typeof window === 'undefined') {
    return 'estatico';
  }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as Navigator & {
    connection?: { saveData?: boolean };
    deviceMemory?: number;
  };
  const override = readTierOverride();
  const base = initialTier({
    reducedMotion,
    saveData: Boolean(nav.connection?.saveData),
    memory: nav.deviceMemory,
    override,
  });
  if (base === 'moderado' && !override && window.innerWidth >= 1024) {
    return 'alto';
  }
  return base;
}

export function pickRandomCardIndex(excludeIndex?: number): number {
  if (cartas.length <= 1) {
    return 0;
  }
  if (excludeIndex === undefined) {
    return Math.floor(Math.random() * cartas.length);
  }
  let candidate = Math.floor(Math.random() * (cartas.length - 1));
  if (candidate >= excludeIndex) {
    candidate += 1;
  }
  return candidate;
}

export function resolveCardIncense(incensoId: string): ProdutoTarot {
  const mappedSlug = CARD_INCENSE_MAP[incensoId] ?? incensoId;
  const mapped = CATALOGO_BY_SLUG[mappedSlug];
  if (mapped) {
    return mapped;
  }
  const fallback = INCENSOS_TAROT[0];
  if (!fallback) {
    throw new Error('Catálogo vazio ao mapear incenso do Tarot.');
  }
  return fallback;
}

export function buildCardWhatsAppUrl(carta: CartaTarot, produto: ProdutoTarot): string {
  const mensagem = `Olá! Tirei a carta ${carta.nome} no site da Lua Arcana e quero o ritual com ${produto.nome} (${produto.colecao} — ${produto.preco}).`;
  return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensagem)}`;
}

export function formatArcanaLabel(carta: CartaTarot): string {
  if (carta.arcano === 'maior') {
    return `Arcano Maior · ${carta.numero}`;
  }
  if (carta.naipe) {
    const label = NAIPE_LABEL[carta.naipe] ?? carta.naipe;
    return `Arcano Menor · ${label}`;
  }
  return 'Arcano Menor';
}

export function getBackImageUrl(tier: Tier): string {
  if (tier === 'alto') {
    return getTarotAssetUrl(tarotAtlasManifest.tiers.alto.back.file);
  }
  if (tier === 'moderado') {
    return getTarotAssetUrl(tarotAtlasManifest.tiers.moderado.back.file);
  }
  return getTarotAssetUrl(tarotAtlasManifest.backDom);
}

export function getBackFallbackUrl(): string {
  return getTarotAssetUrl(tarotAtlasManifest.backSvg);
}

export async function prepareCardFace(
  cardId: string,
  signal?: AbortSignal,
): Promise<HTMLImageElement | null> {
  const src = getTarotAssetUrl(tarotAtlasManifest.dom[cardId]?.file ?? '');
  if (!src || signal?.aborted) {
    return null;
  }
  const image = new Image();
  image.alt = '';
  image.draggable = false;
  image.dataset.tarotFront = '';
  let timeout: number | undefined;
  let cancel: (() => void) | undefined;
  try {
    await new Promise<void>((resolve, reject) => {
      cancel = () => reject();
      signal?.addEventListener('abort', cancel, { once: true });
      image.onerror = reject;
      timeout = window.setTimeout(reject, 12000);
      if (typeof image.decode === 'function') {
        image.src = src;
        void image.decode().then(resolve, reject);
      } else {
        image.onload = () => {
          resolve();
        };
        image.src = src;
      }
    });
    return image;
  } catch {
    image.removeAttribute('src');
    return null;
  } finally {
    if (cancel) {
      signal?.removeEventListener('abort', cancel);
    }
    window.clearTimeout(timeout);
    image.onload = null;
    image.onerror = null;
  }
}
