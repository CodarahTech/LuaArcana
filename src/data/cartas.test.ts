import { describe, expect, it } from 'vitest';
import { buildDeckSpec } from '../../tools/assets-generate/tarot/deckSpec.mjs';
import { CARTAS_POR_ID, cartaPorId, cartas, tarotAtlasManifest } from './cartas.ts';

const generatedAssets = import.meta.glob('../assets/generated/tarot/**/*.{webp,svg}');

function hasGeneratedAsset(relativeFile: string): boolean {
  const key = `../assets/generated/tarot/${relativeFile}`;
  return Object.prototype.hasOwnProperty.call(generatedAssets, key);
}

describe('baralho de tarot (78 cartas RWS 1909)', () => {
  it('contem exatamente 78 cartas com 22 arcanos maiores e 56 menores', () => {
    expect(cartas).toHaveLength(78);

    const maiores = cartas.filter((c) => c.arcano === 'maior');
    const menores = cartas.filter((c) => c.arcano === 'menor');
    expect(maiores).toHaveLength(22);
    expect(menores).toHaveLength(56);

    for (const naipe of ['copas', 'ouros', 'espadas', 'paus'] as const) {
      const doNaipe = menores.filter((c) => c.naipe === naipe);
      expect(doNaipe).toHaveLength(14);
    }
  });

  it('possui IDs estaveis, unicos e consistentes com o gerador', () => {
    const ids = cartas.map((c) => c.id);
    expect(new Set(ids).size).toBe(78);

    for (const carta of cartas) {
      expect(carta.id).toMatch(/^[a-z0-9-]+$/);
      expect(carta.mensagem.length).toBeGreaterThan(10);
      expect(carta.incenso.length).toBeGreaterThan(0);
      expect(cartaPorId(carta.id)).toBe(carta);
      expect(CARTAS_POR_ID[carta.id]).toBe(carta);
    }

    const specIds = buildDeckSpec().map((c: { id: string }) => c.id);
    expect(ids).toEqual(specIds);
  });

  it('alinha todos os IDs e coordenadas com o manifesto e os atlas gerados', () => {
    expect(tarotAtlasManifest.cardCount).toBe(78);
    expect(hasGeneratedAsset(tarotAtlasManifest.backDom)).toBe(true);
    expect(hasGeneratedAsset(tarotAtlasManifest.backSvg)).toBe(true);

    const expectedIds = cartas.map((c) => c.id);
    expect(Object.keys(tarotAtlasManifest.dom)).toEqual(expectedIds);
    for (const id of expectedIds) {
      const domEntry = tarotAtlasManifest.dom[id];
      expect(domEntry).toBeDefined();
      if (domEntry) {
        expect(hasGeneratedAsset(domEntry.file)).toBe(true);
      }
    }

    for (const tierName of ['moderado', 'alto'] as const) {
      const tier = tarotAtlasManifest.tiers[tierName];
      expect(hasGeneratedAsset(tier.back.file)).toBe(true);
      expect(tier.cards.map((c) => c.id)).toEqual(expectedIds);

      for (const page of tier.pages) {
        expect(page.width).toBeLessThanOrEqual(tier.maxPageSize);
        expect(page.height).toBeLessThanOrEqual(tier.maxPageSize);
        expect(hasGeneratedAsset(page.file)).toBe(true);
      }

      for (const entry of tier.cards) {
        const page = tier.pages[entry.pagina];
        expect(page).toBeDefined();
        if (page) {
          expect(entry.x).toBeGreaterThanOrEqual(0);
          expect(entry.y).toBeGreaterThanOrEqual(0);
          expect(entry.x + entry.largura).toBeLessThanOrEqual(page.width);
          expect(entry.y + entry.altura).toBeLessThanOrEqual(page.height);
        }
      }
    }
  });
});
