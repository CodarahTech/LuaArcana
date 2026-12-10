import { cartas, tarotAtlasManifest, type CartaTarot } from '../../data/cartas.ts';
import { catalogo } from '../../data/catalogo.js';
import { initialTier, type Tier } from '../../three/tiers';

export type ProdutoTarot = (typeof catalogo)[number];

export const STAGE_CARD_COUNT = 11;

// 11 arcanos maiores para hidratação determinística.
const INITIAL_STAGE_IDS = [
  '00-o-louco',
  '01-o-mago',
  '02-a-sacerdotisa',
  '06-os-enamorados',
  '09-o-eremita',
  '10-a-roda-da-fortuna',
  '14-a-temperanca',
  '17-a-estrela',
  '18-a-lua',
  '19-o-sol',
  '21-o-mundo',
] as const;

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

const CATALOGO_BY_SLUG: Readonly<Record<string, ProdutoTarot>> = Object.fromEntries(
  catalogo.map((item) => [item.slug, item]),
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

export function getInitialStageCards(): readonly CartaTarot[] {
  const resolved: CartaTarot[] = [];
  for (const id of INITIAL_STAGE_IDS) {
    const found = cartas.find((carta) => carta.id === id);
    if (found) {
      resolved.push(found);
    }
  }
  if (resolved.length === STAGE_CARD_COUNT) {
    return resolved;
  }
  return cartas.slice(0, STAGE_CARD_COUNT);
}

export function pickRandomCardIndex(excludeIndex?: number): number {
  if (cartas.length <= 1) {
    return 0;
  }
  let candidate = Math.floor(Math.random() * cartas.length);
  if (excludeIndex !== undefined && candidate === excludeIndex) {
    candidate = (candidate + 1) % cartas.length;
  }
  return candidate;
}

export function resolveCardIncense(incensoId: string): ProdutoTarot {
  const mappedSlug = CARD_INCENSE_MAP[incensoId] ?? incensoId;
  const mapped = CATALOGO_BY_SLUG[mappedSlug];
  if (mapped) {
    return mapped;
  }
  const fallback = catalogo[0];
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

export function getCardFaceUrl(cardId: string): string {
  const file = tarotAtlasManifest.dom[cardId]?.file;
  return getTarotAssetUrl(file ?? '');
}

export async function prepareCardFace(cardId: string): Promise<void> {
  const src = getCardFaceUrl(cardId);
  if (!src) {
    return;
  }
  const image = new Image();
  if (typeof image.decode === 'function') {
    image.src = src;
    await image.decode().catch(() => {});
  }
}
