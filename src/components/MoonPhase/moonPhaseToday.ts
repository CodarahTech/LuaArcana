const SYNODIC = 29.530588853;
const REFERENCE_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14);
const phases = [
  [0.033, 'Lua Nova'],
  [0.22, 'Lua Crescente'],
  [0.28, 'Quarto Crescente'],
  [0.467, 'Crescente Gibosa'],
  [0.533, 'Lua Cheia'],
  [0.72, 'Minguante Gibosa'],
  [0.78, 'Quarto Minguante'],
  [0.967, 'Lua Minguante'],
] as const;

export function moonAge(date = new Date()) {
  const days = (date.getTime() - REFERENCE_NEW_MOON) / 86_400_000;
  return ((days % SYNODIC) + SYNODIC) % SYNODIC;
}

export function moonPhaseToday(date = new Date()) {
  const age = moonAge(date);
  const phase = age / SYNODIC;
  const name = phases.find(([limit]) => phase < limit)?.[1] ?? 'Lua Nova';
  return { age, phase, name };
}
