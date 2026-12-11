export const SECTION_STATE_KEY = 'lua-arcana:secoes:v1';

type SavedSections = {
  hero: { progress: number };
  rituais: { phase: string };
  produtos: { slug: string; index: number };
  tarot: { result: string | null; lastCard: string | null };
  cristais: { selection: number };
};

function object(value: unknown): Record<string, unknown> {
  if (value && typeof value === 'object') {
    return value as Record<string, unknown>;
  }
  return {};
}

function card(value: unknown): value is string | null {
  return value === null || (typeof value === 'string' && value.length > 0);
}

function decode(value: unknown): Partial<SavedSections> {
  const data = object(value);
  const hero = object(data.hero);
  const rituais = object(data.rituais);
  const produtos = object(data.produtos);
  const tarot = object(data.tarot);
  const cristais = object(data.cristais);
  const result: Partial<SavedSections> = {};

  if (typeof hero.progress === 'number' && hero.progress >= 0 && hero.progress <= 1) {
    result.hero = { progress: hero.progress };
  }
  if (typeof rituais.phase === 'string' && ['nova', 'crescente', 'cheia', 'minguante'].includes(rituais.phase)) {
    result.rituais = { phase: rituais.phase };
  }
  if (typeof produtos.slug === 'string' && produtos.slug && typeof produtos.index === 'number' &&
    Number.isInteger(produtos.index) && produtos.index >= 0) {
    result.produtos = { slug: produtos.slug, index: produtos.index };
  }
  if (card(tarot.result) && card(tarot.lastCard)) {
    result.tarot = { result: tarot.result, lastCard: tarot.lastCard };
  }
  if (typeof cristais.selection === 'number' && Number.isInteger(cristais.selection) && cristais.selection > 0) {
    result.cristais = { selection: cristais.selection };
  }
  return result;
}

export function createSectionStore(storage: () => Storage = () => window.sessionStorage) {
  let values: Partial<SavedSections> = {};
  try {
    values = decode(JSON.parse(storage().getItem(SECTION_STATE_KEY) ?? 'null'));
  } catch {
    // Storage is optional.
  }

  return {
    read<K extends keyof SavedSections>(id: K) {
      return values[id];
    },
    save<K extends keyof SavedSections>(id: K, state: SavedSections[K]) {
      const validated = decode({ [id]: state })[id];
      if (!validated || JSON.stringify(values[id]) === JSON.stringify(validated)) {
        return;
      }
      values[id] = validated;
      try {
        storage().setItem(SECTION_STATE_KEY, JSON.stringify(values));
      } catch {
        // Keep the confirmed state in memory.
      }
    },
  };
}
