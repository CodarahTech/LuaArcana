export type Tier = 'estatico' | 'moderado' | 'alto';
export type AnimatedTier = Exclude<Tier, 'estatico'>;

export const profiles = {
  moderado: { dpr: 1.25 },
  alto: { dpr: 2 },
} as const;

export function initialTier({
  reducedMotion,
  override,
}: {
  reducedMotion: boolean;
  saveData?: boolean;
  memory?: number;
  override?: Tier;
}): Tier {
  if (reducedMotion) {
    return 'estatico';
  }
  return override ?? 'alto';
}
