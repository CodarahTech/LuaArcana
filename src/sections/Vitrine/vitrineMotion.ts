import { createPuff, type PuffController } from './puff';

function bindSmoke(root: HTMLElement, canvas: HTMLCanvasElement | null) {
  const motion = window.matchMedia(
    '(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)',
  );
  let visible = false;
  let puff: PuffController | null = null;

  function stop() {
    puff?.dispose();
    puff = null;
  }

  function setVisible(inView: boolean) {
    visible = inView;
    if (!visible) {
      stop();
    }
  }

  function onHover(event: PointerEvent) {
    if (
      !visible ||
      document.hidden ||
      !canvas ||
      !motion.matches ||
      !(event.target instanceof Element)
    ) {
      return;
    }
    const media = event.target.closest('[data-vt-media]');
    if (!media || (event.relatedTarget instanceof Node && media.contains(event.relatedTarget))) {
      return;
    }
    const bounds = media.getBoundingClientRect();
    const surface = canvas.getBoundingClientRect();
    puff ??= createPuff(canvas);
    puff?.burst(
      bounds.left - surface.left + bounds.width / 2,
      bounds.top - surface.top + bounds.height * 0.35,
      14,
      bounds.width * 0.18,
    );
  }

  root.addEventListener('pointerover', onHover);
  document.addEventListener('visibilitychange', stop);
  motion.addEventListener('change', stop);
  return {
    setVisible,
    dispose() {
      root.removeEventListener('pointerover', onHover);
      document.removeEventListener('visibilitychange', stop);
      motion.removeEventListener('change', stop);
      stop();
    },
  };
}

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

  const smoke = bindSmoke(root, root.querySelector<HTMLCanvasElement>('[data-vt-puff]'));
  const observer = new IntersectionObserver(
    (entries) => {
      const seen: string[] = [];
      for (const { target, isIntersecting, intersectionRatio } of entries) {
        if (target === root) {
          smoke.setVisible(isIntersecting && intersectionRatio > 0);
        } else if (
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
  observer.observe(root);
  for (const card of cards) {
    observer.observe(card);
  }
  return () => {
    observer.disconnect();
    smoke.dispose();
  };
}
