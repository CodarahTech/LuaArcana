export type Tier = 'estatico' | 'moderado' | 'alto';
export type AnimatedTier = Exclude<Tier, 'estatico'>;

export const profiles = {
  moderado: { dpr: 1.25, maxTexture: 1024 },
  alto: { dpr: 2, maxTexture: 2048 },
} as const;

export function initialTier({
  reducedMotion,
  saveData,
  memory,
  override,
}: {
  reducedMotion: boolean;
  saveData?: boolean;
  memory?: number;
  override?: Tier;
}): Tier {
  if (reducedMotion || saveData || (memory !== undefined && memory <= 2)) {
    return 'estatico';
  }
  return override ?? 'moderado';
}

export function frameTier(
  tier: AnimatedTier,
  durations: readonly number[],
  canPromote: boolean,
): Tier {
  if (tier === 'alto' && durations.length >= 120) {
    if (percentile95(durations.slice(-120)) > 33.3) {
      return 'moderado';
    }
  }
  if (tier === 'moderado' && durations.length > 0) {
    const elapsed = durations.reduce((sum, frame) => sum + frame, 0);
    if (elapsed >= 3000 && (durations.length * 1000) / elapsed < 30) {
      return 'estatico';
    }
    if (canPromote && elapsed >= 5000 && percentile95(durations) < 18) {
      return 'alto';
    }
  }
  return tier;
}

function percentile95(samples: readonly number[]) {
  const sorted = [...samples].sort((left, right) => left - right);
  return sorted[Math.ceil(sorted.length * 0.95) - 1] ?? 0;
}
