import { expect, test } from 'vitest';
import { createSectionStore, SECTION_STATE_KEY } from './sectionScrollStore';

test('salva os estados confirmados e descarta valores inválidos ou storage inacessível', () => {
  window.sessionStorage.setItem(SECTION_STATE_KEY, JSON.stringify({ hero: { progress: 3 } }));
  const store = createSectionStore();
  expect(store.read('hero')).toBeUndefined();
  store.save('hero', { progress: 0.7 });
  store.save('rituais', { phase: 'cheia' });
  store.save('produtos', { slug: 'mirra', index: 4 });
  store.save('tarot', { result: 'lua', lastCard: 'lua' });
  store.save('cristais', { selection: 5 });
  const restored = createSectionStore();
  expect(restored.read('hero')).toEqual({ progress: 0.7 });
  expect(restored.read('rituais')?.phase).toBe('cheia');
  expect(restored.read('produtos')?.index).toBe(4);
  expect(restored.read('tarot')?.result).toBe('lua');
  expect(restored.read('cristais')?.selection).toBe(5);
  const memory = createSectionStore(() => { throw new Error('blocked'); });
  memory.save('hero', { progress: 0.6 });
  expect(memory.read('hero')?.progress).toBe(0.6);
});
