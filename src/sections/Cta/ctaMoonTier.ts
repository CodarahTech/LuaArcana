import { initialTier, type Tier } from '../../three/tiers';

interface NavigatorWithHints extends Navigator {
  readonly connection?: {
    readonly saveData?: boolean;
  };
  readonly deviceMemory?: number;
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

export function resolveCtaTier(): Tier {
  if (typeof window === 'undefined') {
    return 'estatico';
  }
  const nav = navigator as NavigatorWithHints;
  return initialTier({
    reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    saveData: Boolean(nav.connection?.saveData),
    memory: nav.deviceMemory,
    override: readTierOverride(),
  });
}

export function subscribeCtaTier(onChange: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const media = window.matchMedia('(prefers-reduced-motion: reduce)');
  media.addEventListener('change', onChange);
  return () => {
    media.removeEventListener('change', onChange);
  };
}

export function getServerCtaTier(): Tier {
  return 'estatico';
}
