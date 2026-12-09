/**
 * Arte ORIGINAL das cartas Lua Arcana: traço fino dourado-prateado, mesmo espírito da logo.
 * Nenhuma figura de baralhos existentes (Rider-Waite etc.) é reproduzida.
 * Cada símbolo é desenhado num quadro 100 x 100.
 */
const star = (x, y, r) =>
  `<path d="M${x} ${y - r} L${x + r * 0.22} ${y - r * 0.22} L${x + r} ${y} L${x + r * 0.22} ${y + r * 0.22} L${x} ${y + r} L${x - r * 0.22} ${y + r * 0.22} L${x - r} ${y} L${x - r * 0.22} ${y - r * 0.22} Z"/>`;

const rays = (cx, cy, r0, r1, n, alt = 0) =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    const R = alt && i % 2 ? r0 + (r1 - r0) * 0.55 : r1;
    return `<line x1="${(cx + Math.cos(a) * r0).toFixed(2)}" y1="${(cy + Math.sin(a) * r0).toFixed(2)}" x2="${(cx + Math.cos(a) * R).toFixed(2)}" y2="${(cy + Math.sin(a) * R).toFixed(2)}"/>`;
  }).join('');

export const SYMBOLS = {
  lua: `
    <path d="M58 22 A28 28 0 1 0 58 78 A22 22 0 1 1 58 22 Z"/>
    ${star(70, 30, 4)}${star(76, 56, 2.6)}${star(64, 72, 1.8)}
    <circle cx="50" cy="50" r="38" stroke-dasharray="1 3.2"/>`,
  sol: `
    <circle cx="50" cy="50" r="15"/><circle cx="50" cy="50" r="10" stroke-dasharray="1 2"/>
    ${rays(50, 50, 20, 38, 24, 1)}
    <circle cx="50" cy="50" r="2" fill="currentColor"/>`,
  estrela: `
    <path d="M50 12 L55 44 L88 50 L55 56 L50 88 L45 56 L12 50 L45 44 Z"/>
    <path d="M50 26 L53 47 L74 50 L53 53 L50 74 L47 53 L26 50 L47 47 Z" opacity=".6"/>
    <circle cx="50" cy="50" r="30" stroke-dasharray="1 3"/>
    ${star(22, 22, 3)}${star(80, 78, 3)}${star(80, 22, 1.8)}${star(20, 80, 1.8)}`,
  olho: `
    <path d="M14 52 Q50 18 86 52 Q50 82 14 52 Z"/>
    <circle cx="50" cy="51" r="13"/><circle cx="50" cy="51" r="5" fill="currentColor"/>
    <path d="M50 51 m-9 -4 a10 10 0 0 1 6 -6" opacity=".6"/>
    ${[-3, -2, -1, 0, 1, 2, 3].map((i) => `<line x1="${50 + i * 9}" y1="${27 + Math.abs(i) * 2.6}" x2="${50 + i * 12}" y2="${17 + Math.abs(i) * 1.2}"/>`).join('')}
    <path d="M38 78 Q50 86 62 78" opacity=".5"/>`,
  mao: `
    <path d="M38 86 L36 58 Q35 52 40 52 Q44 52 44 57 L44 30 Q44 25 48 25 Q52 25 52 30 L52 26 Q52 21 56 21 Q60 21 60 26 L60 30 Q60 26 64 26 Q68 26 68 31 L68 62 Q68 78 58 86 Z"/>
    <path d="M36 66 Q28 56 24 58 Q20 61 26 68 L36 80"/>
    <path d="M44 64 Q52 56 60 64 Q52 72 44 64 Z"/><circle cx="52" cy="64" r="2.4" fill="currentColor"/>
    ${star(30, 26, 3)}${star(78, 46, 2)}`,
  chama: `
    <path d="M50 14 C62 32 74 42 70 62 C67 78 56 86 50 86 C40 86 30 78 30 62 C30 48 40 44 42 30 C46 38 48 40 50 42 C52 32 52 24 50 14 Z"/>
    <path d="M50 46 C56 56 60 62 58 70 C56 78 44 78 42 70 C40 62 46 58 50 46 Z"/>
    <line x1="30" y1="92" x2="70" y2="92"/><line x1="38" y1="96" x2="62" y2="96" opacity=".6"/>`,
  cristal: `
    <path d="M50 10 L66 28 L66 74 L50 90 L34 74 L34 28 Z"/>
    <path d="M50 10 L50 90 M34 28 L50 38 L66 28 M34 74 L50 64 L66 74" opacity=".7"/>
    <path d="M42 33 L42 68" opacity=".4"/>
    ${star(76, 20, 3)}${star(22, 60, 2.2)}`,
  fumaca: `
    <line x1="50" y1="90" x2="50" y2="56"/><circle cx="50" cy="55" r="1.6" fill="currentColor"/>
    <path d="M50 53 C44 46 56 42 50 34 C44 26 58 22 52 14"/>
    <path d="M50 46 C60 42 66 34 60 28 C54 22 64 16 70 18" opacity=".7"/>
    <path d="M50 42 C40 38 34 30 40 24 C46 18 36 12 30 14" opacity=".55"/>
    <path d="M30 90 Q50 96 70 90" />`,
  chave: `
    <circle cx="50" cy="26" r="13"/>
    <path d="M56 17 A10 10 0 1 0 56 35 A8 8 0 1 1 56 17 Z" opacity=".8"/>
    <line x1="50" y1="39" x2="50" y2="88"/>
    <path d="M50 70 L60 70 L60 76 M50 80 L57 80 L57 86"/>
    ${star(74, 54, 2.6)}${star(28, 62, 2)}`,
  portal: `
    <path d="M28 88 L28 40 A22 22 0 0 1 72 40 L72 88"/>
    <path d="M36 88 L36 42 A14 14 0 0 1 64 42 L64 88" opacity=".6"/>
    <path d="M20 88 L80 88 M24 93 L76 93 M28 98 L72 98" opacity=".7"/>
    ${star(50, 52, 6)}
    <circle cx="50" cy="30" r="3"/>`,
  semente: `
    <path d="M50 58 C40 58 36 68 40 76 C44 84 56 84 60 76 C64 68 60 58 50 58 Z"/>
    <path d="M50 58 C50 46 50 40 50 28"/>
    <path d="M50 40 C40 36 34 28 36 20 C44 20 50 28 50 40 Z"/>
    <path d="M50 34 C58 30 64 24 64 16 C56 16 50 22 50 34 Z"/>
    <path d="M44 82 L36 94 M50 84 L50 96 M56 82 L64 94" opacity=".55"/>`,
};

export function frontSVG(c) {
  return `<svg viewBox="0 0 120 200" class="tc__svg" aria-hidden="true">
    <g fill="none" stroke="url(#tcGold)" stroke-width=".7" stroke-linecap="round" stroke-linejoin="round">
      <rect x="6" y="6" width="108" height="188" rx="6"/>
      <rect x="10" y="10" width="100" height="180" rx="4" stroke-width=".4"/>
      ${[[14, 14], [106, 14], [14, 186], [106, 186]].map(([x, y]) => `<g transform="translate(${x} ${y})">${star(0, 0, 3)}</g>`).join('')}
      <line x1="30" y1="34" x2="90" y2="34" stroke-width=".4"/>
      <line x1="30" y1="160" x2="90" y2="160" stroke-width=".4"/>
      <g transform="translate(10 50)" stroke-width="1" color="#E6D6B0">${SYMBOLS[c.simbolo]}</g>
    </g>
    <text x="60" y="28" text-anchor="middle" font-family="Cormorant Garamond" font-size="10" letter-spacing="3" fill="#E6D6B0">${c.numero}</text>
    <text x="60" y="176" text-anchor="middle" font-family="Cormorant Garamond" font-size="10.5" letter-spacing="2.6" fill="#ECEEF2">${c.nome.toUpperCase()}</text>
  </svg>`;
}

export const goldDefs = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
  <linearGradient id="tcGold" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#F3E3BC"/><stop offset=".45" stop-color="#C9B48A"/><stop offset=".7" stop-color="#BAC6D6"/><stop offset="1" stop-color="#ECEEF2"/>
  </linearGradient></defs></svg>`;
