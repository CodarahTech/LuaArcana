/**
 * Ilustrações vetoriais dos produtos — PLACEHOLDERS até chegarem as fotos reais.
 * Se o produto tiver `imagem`, a vitrine usa a foto no lugar destas ilustrações.
 */
let uid = 0;

function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const t = f < 0 ? 0 : 255, p = Math.abs(f);
  r = Math.round((t - r) * p + r);
  g = Math.round((t - g) * p + g);
  b = Math.round((t - b) * p + b);
  return `rgb(${r},${g},${b})`;
}

const miniRing = (cx, cy, r, color) => `
  <g fill="none" stroke="${color}" stroke-width="1">
    <circle cx="${cx}" cy="${cy}" r="${r}"/><circle cx="${cx}" cy="${cy}" r="${r * 0.6}"/>
    <line x1="${cx - r * 1.3}" y1="${cy}" x2="${cx + r * 1.3}" y2="${cy}"/>
    ${[0, 1, 2, 3, 4, 5, 6].map((i) => {
      const a = Math.PI * (0.75 + i * 0.12);
      return `<circle cx="${cx + Math.cos(a) * r * 0.8}" cy="${cy + Math.sin(a) * r * 0.8}" r="${r * (0.08 + Math.sin((i / 6) * Math.PI) * 0.06)}"/>`;
    }).join('')}
  </g>`;

function vareta(c, id) {
  const sticks = [-22, -11, 0, 11, 22]
    .map((a, i) => {
      const len = 300 - Math.abs(a) * 1.6;
      return `<g transform="rotate(${a * 0.45} 150 360)">
        <rect x="147" y="${360 - len}" width="6" height="${len - 70}" rx="3" fill="url(#coat${id})"/>
        <rect x="148.5" y="${360 - 72}" width="3" height="74" fill="#C9A170"/>
        <circle cx="150" cy="${360 - len}" r="3.2" fill="${i === 2 ? '#E8A25C' : shade(c, -0.55)}"/>
      </g>`;
    })
    .join('');
  return `
    <defs><linearGradient id="coat${id}" x1="0" x2="1">
      <stop offset="0" stop-color="${shade(c, -0.55)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -0.65)}"/>
    </linearGradient></defs>
    ${sticks}
    <rect x="118" y="250" width="64" height="34" rx="2" fill="#ECEEF2"/>
    <rect x="118" y="250" width="64" height="34" rx="2" fill="none" stroke="${shade(c, -0.3)}" stroke-width=".8"/>
    ${miniRing(150, 263, 7, '#231F20')}
    <text x="150" y="280" text-anchor="middle" font-family="Cormorant Garamond" font-size="7" letter-spacing="2" fill="#231F20">LUA ARCANA</text>`;
}

function cone(c, id) {
  const cones = [
    [110, 290, 1],
    [190, 292, 0.95],
    [150, 300, 1.1],
  ]
    .map(
      ([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})">
        <path d="M-22 0 L0 -70 L22 0 Z" fill="url(#cone${id})"/>
        <path d="M-22 0 Q0 7 22 0" fill="${shade(c, -0.6)}"/>
        <circle cx="0" cy="-70" r="2.6" fill="#E8A25C"/>
      </g>`
    )
    .join('');
  return `
    <defs>
      <linearGradient id="cone${id}" x1="0" x2="1"><stop offset="0" stop-color="${shade(c, -0.5)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -0.6)}"/></linearGradient>
      <linearGradient id="dish${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2A3150"/><stop offset="1" stop-color="#0E1222"/></linearGradient>
    </defs>
    <ellipse cx="150" cy="318" rx="110" ry="26" fill="url(#dish${id})" stroke="#7E99B7" stroke-width=".8"/>
    <ellipse cx="150" cy="312" rx="92" ry="17" fill="#141a30"/>
    ${cones}`;
}

function massala(c, id) {
  return `
    <defs>
      <linearGradient id="pk${id}" x1="0" x2="1"><stop offset="0" stop-color="#1A2140"/><stop offset=".5" stop-color="#23305C"/><stop offset="1" stop-color="#121831"/></linearGradient>
      <linearGradient id="ms${id}" x1="0" x2="1"><stop offset="0" stop-color="${shade(c, -0.5)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -0.6)}"/></linearGradient>
    </defs>
    ${[-14, -4, 6, 16]
      .map(
        (x, i) => `<rect x="${146 + x}" y="${40 + i * 9}" width="8" height="170" rx="4" fill="url(#ms${id})"/>
        <rect x="${146 + x}" y="${40 + i * 9}" width="8" height="170" rx="4" fill="none" stroke="${shade(c, -0.7)}" stroke-dasharray="1 3" stroke-width="1.4"/>`
      )
      .join('')}
    <path d="M92 150 L208 150 L214 360 L86 360 Z" fill="url(#pk${id})" stroke="#7E99B7" stroke-width=".8"/>
    <path d="M92 150 L150 172 L208 150" fill="none" stroke="#BAC6D6" stroke-width=".6" opacity=".6"/>
    ${miniRing(150, 245, 26, '#BAC6D6')}
    <text x="150" y="300" text-anchor="middle" font-family="Cormorant Garamond" font-size="12" letter-spacing="4" fill="#ECEEF2">LUA ARCANA</text>
    <text x="150" y="316" text-anchor="middle" font-family="Montserrat" font-size="5.5" letter-spacing="3" fill="#7E99B7">MASSALA · ${c === '#9C8FC4' ? 'LAVANDA' : 'OLÍBANO'}</text>`;
}

function incensario(c, id) {
  return `
    <defs>
      <linearGradient id="cr${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c, 0.35)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${shade(c, -0.6)}"/></linearGradient>
      <radialGradient id="em${id}"><stop offset="0" stop-color="#FFD9A8"/><stop offset="1" stop-color="#E8A25C" stop-opacity="0"/></radialGradient>
    </defs>
    <g transform="translate(150 300)">
      <path d="M-120 0 C-120 -55 -60 -95 10 -95 C-40 -70 -62 -30 -50 10 C-36 52 20 72 80 62 C40 95 -120 75 -120 0 Z" fill="url(#cr${id})" stroke="#BAC6D6" stroke-width=".8"/>
      <path d="M-104 4 C-102 -40 -62 -74 -20 -82" fill="none" stroke="#ECEEF2" stroke-width="1.4" opacity=".5"/>
      <circle cx="-62" cy="18" r="5" fill="#0A0C14"/>
    </g>
    <g transform="rotate(16 88 318)">
      <rect x="86" y="80" width="5" height="190" rx="2.5" fill="#3a2620"/>
      <rect x="87" y="268" width="3" height="50" fill="#C9A170"/>
      <circle cx="88.5" cy="80" r="14" fill="url(#em${id})"/>
      <circle cx="88.5" cy="80" r="2.6" fill="#E8A25C"/>
    </g>`;
}

function kit(c, id) {
  return `
    <defs>
      <linearGradient id="bx${id}" x1="0" x2="1"><stop offset="0" stop-color="#121831"/><stop offset="1" stop-color="#1E2850"/></linearGradient>
      <linearGradient id="qz${id}" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".5" stop-color="${c}" stop-opacity=".7"/><stop offset="1" stop-color="#7E99B7" stop-opacity=".9"/></linearGradient>
    </defs>
    <path d="M60 200 L150 170 L240 200 L150 232 Z" fill="#202a52" stroke="#7E99B7" stroke-width=".8"/>
    <g transform="rotate(-8 150 190)">
      ${[0, 1, 2].map((i) => `<rect x="${170 + i * 9}" y="60" width="5" height="150" rx="2.5" fill="#3a2620"/><circle cx="${172.5 + i * 9}" cy="60" r="2.4" fill="${i === 1 ? '#E8A25C' : '#2a1a14'}"/>`).join('')}
    </g>
    <path d="M110 196 L122 110 L136 92 L150 110 L156 196 Z" fill="url(#qz${id})" stroke="#ECEEF2" stroke-width=".8"/>
    <path d="M122 110 L136 128 L150 110 M136 128 L136 196" fill="none" stroke="#ECEEF2" stroke-width=".6" opacity=".7"/>
    <rect x="80" y="140" width="24" height="56" rx="3" fill="#ECEEF2"/><path d="M92 140 v-10" stroke="#231F20"/><ellipse cx="92" cy="122" rx="4" ry="8" fill="#E8A25C" opacity=".9"/>
    <path d="M60 200 L150 232 L150 330 L60 296 Z" fill="url(#bx${id})" stroke="#7E99B7" stroke-width=".8"/>
    <path d="M240 200 L150 232 L150 330 L240 296 Z" fill="#0e1328" stroke="#7E99B7" stroke-width=".8"/>
    ${miniRing(105, 262, 18, '#BAC6D6')}
    <text x="196" y="268" text-anchor="middle" font-family="Cormorant Garamond" font-size="10" letter-spacing="3" fill="#ECEEF2" transform="skewY(-19) translate(0 70)">RITUAL</text>`;
}

const ART = { vareta, cone, massala, incensario, kit };

export function productArt(p) {
  if (p.imagem) return `<img src="${p.imagem}" alt="${p.nome}" loading="lazy" />`;
  const id = 'pa' + uid++;
  const body = (ART[p.forma] || vareta)(p.cor, id);
  return `<svg viewBox="0 0 300 400" class="product-art" role="img" aria-label="${p.nome} (ilustração provisória)">${body}</svg>`;
}
