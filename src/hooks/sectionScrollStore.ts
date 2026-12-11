export const SECTION_STATE_KEY = 'lua-arcana:secoes:v1';

type SavedSections = {
  rituais: { phase: string };
  produtos: { slug: string; index: number };
  tarot: { result: string | null; lastCard: string | null };
  cristais: { selection: number };
  steps: Record<string, string>;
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
  const rituais = object(data.rituais);
  const produtos = object(data.produtos);
  const tarot = object(data.tarot);
  const cristais = object(data.cristais);
  const result: Partial<SavedSections> = {};
  result.steps = Object.fromEntries(Object.entries(object(data.steps)).filter((entry): entry is [string, string] =>
    typeof entry[1] === 'string' && entry[1].length > 0));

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

  function persist() {
    try {
      storage().setItem(SECTION_STATE_KEY, JSON.stringify(values));
    } catch {
      // Keep the confirmed state in memory.
    }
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
      persist();
    },
    readStep(id: string) {
      if (values.steps && Object.hasOwn(values.steps, id)) {
        return values.steps[id];
      }
      if (id === 'rituais' && values.rituais) {
        return 'ritual-' + values.rituais.phase;
      }
      return undefined;
    },
    saveStep(id: string, step: string) {
      this.save('steps', { ...values.steps, [id]: step });
    },
    clearSteps() {
      if (Object.keys(values.steps ?? {}).length || values.rituais) {
        delete values.steps;
        delete values.rituais;
        persist();
      }
    },
  };
}
