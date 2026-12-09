// Fase da lua (aproximação pelo ciclo sinódico médio — suficiente para um rótulo).
const SYNODIC = 29.530588853;
const REF_NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // lua nova de referência

export function moonAge(date = new Date()) {
  const days = (date.getTime() - REF_NEW_MOON) / 86400000;
  return ((days % SYNODIC) + SYNODIC) % SYNODIC;
}

export function moonPhaseToday(date = new Date()) {
  const age = moonAge(date);
  const phase = age / SYNODIC; // 0 nova · 0.5 cheia
  let name;
  if (phase < 0.033 || phase >= 0.967) name = 'Lua Nova';
  else if (phase < 0.22) name = 'Lua Crescente';
  else if (phase < 0.28) name = 'Quarto Crescente';
  else if (phase < 0.467) name = 'Crescente Gibosa';
  else if (phase < 0.533) name = 'Lua Cheia';
  else if (phase < 0.72) name = 'Minguante Gibosa';
  else if (phase < 0.78) name = 'Quarto Minguante';
  else name = 'Lua Minguante';
  return { phase, age, name };
}
