import { useEffect, useState } from 'react';
import { anchorId } from '../../hooks/sectionRegistry';
import { useSectionAdapter } from '../../hooks/useSectionAdapter';
import { vitrineAnchorId, type ColecaoVitrine } from './vitrineCatalog';

const adapter = { id: 'produtos' };

export function useVitrineAdapter(colecoes: readonly ColecaoVitrine[]) {
  const { controller, mounted } = useSectionAdapter(adapter);
  const [selected, setSelected] = useState<string>();

  useEffect(() => {
    const items = colecoes.flatMap(({ itens }) => itens);
    let cancelled = false;
    function sync() {
      const id = anchorId(location.hash);
      const index = items.findIndex(({ slug }) => vitrineAnchorId(slug) === id);
      const item = items[index];
      if (item) {
        controller?.store.save('produtos', { slug: item.slug, index });
        setSelected(item.slug);
      } else {
        const saved = controller?.store.read('produtos');
        const previous = items.find(({ slug }) => slug === saved?.slug);
        setSelected(previous?.slug ?? items[saved?.index ?? -1]?.slug);
      }
    }

    const unsubscribe = controller?.subscribe(sync);
    window.addEventListener('hashchange', sync);
    queueMicrotask(() => {
      if (!cancelled) {
        sync();
      }
    });
    return () => {
      cancelled = true;
      unsubscribe?.();
      window.removeEventListener('hashchange', sync);
    };
  }, [colecoes, controller]);

  return { mounted, selected };
}
