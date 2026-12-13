const FRAME_NAMES = [
  'nova',
  'crescente-concava',
  'crescente',
  'crescente-gibosa',
  'cheia',
  'minguante-gibosa',
  'minguante',
  'minguante-concava',
] as const;

export function moonImage(frame: number) {
  const base = import.meta.env.BASE_URL + 'rituais/luas/' + FRAME_NAMES[frame];
  return {
    src: base + '-640.webp',
    srcSet: base + '-384.webp 384w, ' + base + '-640.webp 640w',
    sizes: '(max-width: 900px) min(32vw, 14svh), min(24vw, 27vh, 293px)',
  };
}

function prepareFrame(frame: number) {
  const image = new Image(640, 640);
  const { sizes, srcSet, src } = moonImage(frame);
  image.alt = '';
  image.sizes = sizes;
  image.srcset = srcSet;
  image.src = src;
  return image.decode().then(
    () => image,
    () => null,
  );
}

function createFrameCache(initial: HTMLImageElement, initialFrame: number) {
  const frames = new Map<number, ReturnType<typeof prepareFrame>>();

  function get(frame: number) {
    if (frame === initialFrame) {
      return initial.decode().then(() => initial, () => null);
    }

    const cached = frames.get(frame);
    if (cached) {
      return cached;
    }

    const request = prepareFrame(frame);
    frames.set(frame, request);
    void request.then((image) => {
      if (!image) {
        frames.delete(frame);
      }
    });
    return request;
  }

  function preload(frame: number) {
    for (const neighbor of [frame - 1, frame + 1]) {
      if (neighbor >= 0 && neighbor < FRAME_NAMES.length) {
        void get(neighbor);
      }
    }
  }

  return { get, preload };
}

function createMoonLayers(layers: HTMLElement, initial: HTMLImageElement) {
  let visible = initial;
  let disposed = false;
  let fade: Animation | undefined;

  function remove(image: HTMLImageElement) {
    if (image === initial) {
      initial.hidden = true;
      initial.style.zIndex = '';
    } else {
      image.remove();
    }
  }

  async function show(image: HTMLImageElement, duration: number) {
    if (image === initial) {
      initial.style.zIndex = '1';
      initial.hidden = false;
    } else {
      layers.append(image);
    }

    if (duration > 0) {
      fade = image.animate([{ opacity: 0 }, { opacity: 1 }], { duration, easing: 'ease' });
      try {
        await fade.finished;
      } catch {
        if (!disposed) {
          remove(image);
        }
        return false;
      } finally {
        fade = undefined;
      }
    }

    remove(visible);
    initial.style.zIndex = '';
    visible = image;
    return true;
  }

  return {
    show,
    cancel() {
      fade?.cancel();
    },
    accelerate(distance: number) {
      if (fade && distance > 2) {
        fade.updatePlaybackRate(Math.max(fade.playbackRate, distance / 2));
      }
    },
    dispose() {
      disposed = true;
      fade?.cancel();
      layers.replaceChildren();
      initial.style.zIndex = '';
      initial.hidden = false;
    },
  };
}

export function bindMoonFrames(layers: HTMLElement, initial: HTMLImageElement, initialFrame: number) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const cache = createFrameCache(initial, initialFrame);
  const display = createMoonLayers(layers, initial);
  let current = initialFrame;
  let target = initialFrame;
  let animate = false;
  let running = false;
  let disposed = false;

  function nextFrame() {
    if (!animate || motion.matches) {
      return target;
    }
    return current + Math.sign(target - current);
  }

  async function advance() {
    if (running || disposed) {
      return;
    }

    running = true;
    // Divide the transition across the intermediate frames of a scroll jump.
    let stepDuration = 560 / Math.max(1, Math.abs(target - current));
    while (!disposed && current !== target) {
      const next = nextFrame();
      const image = await cache.get(next);
      if (disposed) {
        break;
      }
      if (next !== nextFrame()) {
        continue;
      }
      if (!image) {
        break;
      }

      stepDuration = Math.min(stepDuration, 560 / Math.max(1, Math.abs(target - current)));
      let duration = stepDuration;
      if (!animate) {
        duration = 0;
      } else if (motion.matches) {
        duration = 120;
      }

      if (await display.show(image, duration)) {
        current = next;
        cache.preload(current);
      }
    }
    running = false;
  }

  function onMotionChange() {
    display.cancel();
    void advance();
  }

  motion.addEventListener('change', onMotionChange);
  cache.preload(initialFrame);
  return {
    show(frame: number, shouldAnimate: boolean) {
      target = frame;
      animate = shouldAnimate;
      if (!animate) {
        display.cancel();
      }
      cache.preload(target);
      display.accelerate(Math.abs(target - current));
      void advance();
    },
    dispose() {
      disposed = true;
      motion.removeEventListener('change', onMotionChange);
      display.dispose();
    },
  };
}
