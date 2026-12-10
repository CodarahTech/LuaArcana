import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { fases } from '../../data/fases.js';
import { produtos, whatsLink } from '../../data/produtos.js';
import { ringSVG, phasePath } from '../../lib/moonRing.js';
import { productArt } from '../../lib/productArt.js';
import { sealSVG } from '../../lib/seal.js';
import './rituais.css';

const byId = Object.fromEntries(produtos.map((p) => [p.id, p]));

/** Rituais das fases: seção fixa; o scroll passa de Lua Nova → Crescente → Cheia → Minguante. */
export function initRituais({ reduced }) {
  const root = document.querySelector('[data-rituais]');
  root.innerHTML = `
    <div class="rt__sticky">
      <div class="rt__bg" data-rt-bg></div>
      <header class="rt__head">
        <p class="eyebrow">Rituais das fases</p>
        <h2 class="rt__title">Cada fase pede <em>um ritual.</em></h2>
      </header>

      <div class="rt__grid">
        <div class="rt__info">
          <p class="rt__index"><span data-rt-index>01</span> / 04</p>
          <div class="rt__panels">
            ${fases
              .map(
                (f, i) => `
              <article class="rt__panel" data-rt-panel="${i}">
                <p class="eyebrow rt__intent">Intenção · ${f.intencao}</p>
                <h3 class="rt__name">${f.nome}</h3>
                <p class="rt__text">${f.texto}</p>
                <p class="rt__ritual"><span>Ritual</span>${f.ritual}</p>
                <p class="rt__suggest">Incenso sugerido · <strong>${byId[f.incenso].nome}</strong></p>
              </article>`
              )
              .join('')}
          </div>
        </div>

        <div class="rt__moon">
          <div class="rt__ring" data-rt-ring>${ringSVG({ gradient: true, strokeScale: 1.1 })}</div>
          <svg class="rt__disk" viewBox="0 0 300 300" aria-hidden="true">
            <defs>
              <radialGradient id="rtLit" cx="40%" cy="38%" r="70%">
                <stop offset="0" stop-color="#ffffff"/>
                <stop offset=".55" stop-color="#dfe6f0"/>
                <stop offset="1" stop-color="#7E99B7"/>
              </radialGradient>
              <filter id="rtMaria" x="-20%" y="-20%" width="140%" height="140%">
                <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="4" seed="7"/>
                <feColorMatrix values="0 0 0 0 .35  0 0 0 0 .42  0 0 0 0 .55  0 0 0 -2.2 1.35"/>
                <feComposite in2="SourceGraphic" operator="in"/>
              </filter>
              <mask id="rtMask"><path data-rt-phase fill="#fff" d=""/></mask>
              <clipPath id="rtClip"><circle cx="150" cy="150" r="118"/></clipPath>
            </defs>
            <circle cx="150" cy="150" r="118" fill="#0d1226"/>
            <g opacity=".14" clip-path="url(#rtClip)">
              <circle cx="150" cy="150" r="118" fill="url(#rtLit)"/>
              <circle cx="150" cy="150" r="118" fill="#000" filter="url(#rtMaria)"/>
            </g>
            <g mask="url(#rtMask)">
              <circle cx="150" cy="150" r="118" fill="url(#rtLit)"/>
              <circle cx="150" cy="150" r="118" fill="#000" filter="url(#rtMaria)" opacity=".9"/>
            </g>
            <circle cx="150" cy="150" r="118" fill="none" stroke="rgba(186,198,214,.25)" stroke-width=".6"/>
          </svg>
          <div class="rt__glow" data-rt-glow></div>
        </div>

        <div class="rt__product">
          <p class="eyebrow">Incenso sugerido</p>
          <div class="rt__products">
            ${fases
              .map((f, i) => {
                const p = byId[f.incenso];
                return `<a class="rt__card" data-rt-card="${i}" href="${whatsLink(`Olá! Quero o incenso ${p.nome} para o ritual da ${f.nome}.`)}" target="_blank" rel="noopener">
                  <div class="rt__card-art">${productArt(p)}</div>
                  <div class="rt__card-meta">
                    <strong>${p.nome}</strong>
                    <span>${p.notas.join(' · ')}</span>
                    <em>Pedir no WhatsApp →</em>
                  </div>
                </a>`;
              })
              .join('')}
          </div>
        </div>
      </div>

      <div class="rt__timeline">
        ${fases.map((f, i) => `<button class="rt__tick" data-rt-tick="${i}"><span class="rt__tick-moon"><svg viewBox="0 0 20 20"><circle cx="10" cy="10" r="8" fill="none" stroke="currentColor" stroke-width=".8"/><path d="${phasePath(10, 10, 8, f.fase === 0 ? 0.03 : f.fase)}" fill="currentColor"/></svg></span>${f.nome}</button>`).join('')}
        <div class="rt__bar"><i data-rt-bar></i></div>
      </div>

      <div class="rt__seal">${sealSVG()}</div>
    </div>
  `;

  const phaseEl = root.querySelector('[data-rt-phase]');
  const ring = root.querySelector('[data-rt-ring] svg');
  const glow = root.querySelector('[data-rt-glow]');
  const idxEl = root.querySelector('[data-rt-index]');
  const panels = [...root.querySelectorAll('[data-rt-panel]')];
  const cards = [...root.querySelectorAll('[data-rt-card]')];
  const ticks = [...root.querySelectorAll('[data-rt-tick]')];
  const bar = root.querySelector('[data-rt-bar]');
  const bg = root.querySelector('[data-rt-bg]');
  const moonStrokes = [...ring.querySelectorAll('[data-moon-stroke]')];

  gsap.set(panels, { autoAlpha: 0 });
  gsap.set(cards, { autoAlpha: 0 });

  let current = -1;
  function show(i) {
    if (i === current) return;
    const prev = current;
    current = i;
    idxEl.textContent = String(i + 1).padStart(2, '0');
    ticks.forEach((t, k) => t.classList.toggle('is-active', k === i));
    if (prev >= 0) {
      gsap.to(panels[prev], { autoAlpha: 0, y: -30, filter: 'blur(8px)', duration: 0.6, ease: 'power2.in', overwrite: true });
      gsap.to(cards[prev], { autoAlpha: 0, y: -20, rotate: -6, duration: 0.5, ease: 'power2.in', overwrite: true });
    }
    const p = panels[i];
    gsap.fromTo(p, { autoAlpha: 0, y: 40, filter: 'blur(8px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1.1, ease: 'expo.out', delay: prev >= 0 ? 0.35 : 0, overwrite: true });
    gsap.fromTo(
      p.querySelector('.rt__name'),
      { yPercent: 60, opacity: 0 },
      { yPercent: 0, opacity: 1, duration: 1.3, ease: 'expo.out', delay: prev >= 0 ? 0.4 : 0.05 }
    );
    gsap.fromTo(cards[i], { autoAlpha: 0, y: 40, rotate: 8 }, { autoAlpha: 1, y: 0, rotate: -3, duration: 1.2, ease: 'expo.out', delay: prev >= 0 ? 0.45 : 0.1, overwrite: true });
  }
  show(0);

  // fase contínua com o scroll, com "patamares" em cada fase
  const plateau = (p) => {
    const seg = p * 3; // 0..3
    const i = Math.floor(Math.min(seg, 2.999));
    const f = seg - i;
    const eased = f < 0.35 ? 0 : f > 0.65 ? 1 : gsap.parseEase('power2.inOut')((f - 0.35) / 0.3);
    return (i + eased) / 3;
  };

  const st = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate(self) {
      const p = self.progress;
      const q = reduced ? Math.round(p * 3) / 3 : plateau(p);
      const phase = q * 0.75 + 0.012;
      phaseEl.setAttribute('d', phasePath(150, 150, 118, phase));
      ring.style.transform = `rotate(${-q * 270}deg)`;
      const lit = 0.5 - 0.5 * Math.cos(phase * Math.PI * 2); // 0 nova · 1 cheia
      glow.style.opacity = String(0.15 + lit * 0.85);
      bg.style.opacity = String(0.4 + lit * 0.6);
      bar.style.transform = `scaleX(${p})`;
      // a lua do anel correspondente à fase acende
      const hl = Math.round(q * 3);
      moonStrokes.forEach((s) => {
        const m = +s.dataset.moonStroke;
        const target = [2, 5, 6, 9][hl];
        s.classList.toggle('is-lit', m === target);
      });
      show(Math.min(3, Math.round(q * 3)));
    },
  });

  ticks.forEach((t, i) =>
    t.addEventListener('click', () => {
      const y = st.start + ((st.end - st.start) * i) / 3;
      window.__lenis?.scrollTo(y, { duration: 1.6 });
    })
  );
}
