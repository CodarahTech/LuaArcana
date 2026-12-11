export function bindVitrineMotion(
  root: HTMLElement,
  onVisible: (slugs: readonly string[]) => void,
): () => void {
  const cards = [...root.querySelectorAll<HTMLElement>('article[data-slug]')];

  if (typeof IntersectionObserver !== 'function') {
    let active = true;
    queueMicrotask(() => {
      if (active) {
        onVisible(cards.flatMap((card) => card.dataset.slug ?? []));
      }
    });
    return () => {
      active = false;
    };
  }

  const observer = new IntersectionObserver(
    (entries) => {
      const seen: string[] = [];
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        if (
          target instanceof HTMLElement &&
          isIntersecting &&
          intersectionRatio > 0 &&
          target.dataset.slug
        ) {
          seen.push(target.dataset.slug);
          target.dataset.vtVisible = '';
          observer.unobserve(target);
        }
      }
      if (seen.length > 0) {
        onVisible(seen);
      }
    },
    { threshold: [0, 0.01] },
  );
  for (const card of cards) {
    observer.observe(card);
  }
  return () => {
    observer.disconnect();
  };
}
