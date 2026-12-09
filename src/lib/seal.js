let uid = 0;
/** Selo de texto circular girando (como o da Agrumea). */
export function sealSVG(text = 'LUA ARCANA • INCENSOS E INCENSÁRIOS • ', center = '') {
  const id = 'seal' + uid++;
  return `<div class="seal"><svg viewBox="0 0 200 200" aria-hidden="true">
    <defs><path id="${id}" d="M100 100 m-78 0 a78 78 0 1 1 156 0 a78 78 0 1 1 -156 0"/></defs>
    <g class="seal__spin"><text font-family="Montserrat" font-size="12.4" letter-spacing="5.2" fill="currentColor">
      <textPath href="#${id}" startOffset="0">${text}${text}</textPath>
    </text></g>
    ${center}
  </svg></div>`;
}
