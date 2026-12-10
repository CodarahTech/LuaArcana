import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { produtos, categorias, whatsLink } from '../../data/produtos.js';
import { productArt } from '../../lib/productArt.js';
import { sealSVG } from '../../lib/seal.js';
import { createPuff } from '../../lib/puff.js';
import './vitrine.css';

const wa = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3a.5.5 0 0 0 0-.5l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.9 11.9 0 0 0 4.5 4c1.7.7 2.4.8 3.2.7a2.8 2.8 0 0 0 1.8-1.3 2.3 2.3 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3Z"/></svg>`;

/** Vitrine (Agrumea): produtos grandes, inclinados, flutuando; o scroll troca um pelo outro. */
export function initVitrine({ reduced, mobile }) {
  const root = document.querySelector('[data-vitrine]');
  const N = produtos.length;
  root.style.setProperty('--n', N);

  root.innerHTML = `
    <div class="vt__sticky">
      <div class="vt__word" aria-hidden="true"><span data-vt-word>${categorias[0].nome}</span></div>

      <header class="vt__head">
        <p class="eyebrow">Vitrine</p>
        <div class="vt__category">
          <label for="categoria-produtos">Categoria dos produtos</label>
          <select id="categoria-produtos" data-vt-category>
            ${categorias.map((c) => `<option value="${c.id}">${c.nome}</option>`).join('')}
          </select>
        </div>
      </header>

      <div class="vt__stage" data-vt-stage>
        <canvas class="vt__puff" data-vt-puff></canvas>
        ${produtos
          .map(
            (p, i) => `
          <div class="vt__item" data-vt-item="${i}">
            <div class="vt__float">
              <div class="vt__shadow"></div>
              <div class="vt__art">${productArt(p)}</div>
            </div>
          </div>`
          )
          .join('')}
      </div>

      <div class="vt__meta">
        <p class="vt__count"><span data-vt-count>01</span> / ${String(N).padStart(2, '0')}</p>
        <div class="vt__names">
          ${produtos.map((p, i) => `<h3 class="vt__name" data-vt-name="${i}"><span class="eyebrow">${p.tipo}</span>${p.nome}</h3>`).join('')}
        </div>
      </div>

      <div class="vt__info">
        ${produtos
          .map(
            (p, i) => `
          <div class="vt__detail" data-vt-detail="${i}">
            <p class="vt__notes">${p.notas.join(' · ')}</p>
            <p class="vt__desc">${p.descricao}</p>
            <a class="btn btn--solid" data-magnetic href="${whatsLink(`Olá! Tenho interesse em ${p.nome} (${p.tipo}).`)}" target="_blank" rel="noopener"><span class="btn__inner">${wa} Pedir no WhatsApp</span></a>
          </div>`
          )
          .join('')}
      </div>

      <div class="vt__seal">${sealSVG('ROLE PARA DESCOBRIR • VITRINE LUA ARCANA • ', '<circle cx="100" cy="100" r="3" fill="#E8A25C"/>')}</div>
      <div class="vt__hint">Role para ver mais produtos</div>
    </div>
  `;

  const items = [...root.querySelectorAll('[data-vt-item]')];
  const names = [...root.querySelectorAll('[data-vt-name]')];
  const details = [...root.querySelectorAll('[data-vt-detail]')];
  const category = root.querySelector('[data-vt-category]');
  const word = root.querySelector('[data-vt-word]');
  const count = root.querySelector('[data-vt-count]');
  const stage = root.querySelector('[data-vt-stage]');
  const puff = reduced || mobile ? null : createPuff(root.querySelector('[data-vt-puff]'));

  const floats = items.map((item, i) => {
    const float = item.querySelector('.vt__float');
    gsap.set(float, { rotate: -16 + (i % 3) * 6 });
    return float;
  });
  let floating;
  function updateFloat(active) {
    floating?.revert();
    floating = active && !reduced && current >= 0
      ? gsap.to(floats[current], { y: -14, rotate: '+=4', duration: 2.8, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      : null;
  }
  gsap.set(items, { autoAlpha: 0, xPercent: 60, rotate: 30, scale: 0.7 });
  gsap.set(names, { autoAlpha: 0, yPercent: 40 });
  gsap.set(details, { autoAlpha: 0 });
  details.forEach((detail) => { detail.inert = true; });

  let current = -1;
  function go(i, active) {
    if (i === current) return;
    const dir = i > current ? 1 : -1;
    const prev = current;
    current = i;
    count.textContent = String(i + 1).padStart(2, '0');
    const p = produtos[i];
    const cat = categorias.find((c) => c.id === p.categoria);
    if (category.value !== p.categoria) category.value = p.categoria;
    updateFloat(active);
    if (word.textContent !== cat.nome || gsap.isTweening(word)) {
      gsap.to(word, {
        yPercent: -30 * dir, autoAlpha: 0, duration: reduced ? 0 : 0.25, ease: 'power2.in', overwrite: true,
        onComplete: () => {
          word.textContent = cat.nome;
          word.style.fontSize = `min(17vw, ${(150 / cat.nome.length).toFixed(1)}vw)`;
          gsap.fromTo(word, { yPercent: 30 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: reduced ? 0 : 0.5, ease: 'expo.out', overwrite: true });
        },
      });
    }
    if (prev >= 0) {
      if (details[prev].contains(document.activeElement)) category.focus({ preventScroll: true });
      details[prev].inert = true;
      gsap.to(items[prev], { xPercent: -70 * dir, yPercent: -10, rotate: -40 * dir, scale: 0.7, autoAlpha: 0, duration: reduced ? 0 : 0.55, ease: 'expo.inOut', overwrite: true });
      gsap.to(names[prev], { yPercent: -40 * dir, autoAlpha: 0, duration: reduced ? 0 : 0.25, ease: 'power2.in', overwrite: true });
      gsap.to(details[prev], { autoAlpha: 0, duration: reduced ? 0 : 0.2, overwrite: true });
    }
    gsap.fromTo(
      items[i],
      { xPercent: 70 * dir, yPercent: 10, rotate: 40 * dir, scale: 0.7, autoAlpha: 0 },
      { xPercent: 0, yPercent: 0, rotate: 0, scale: 1, autoAlpha: 1, duration: reduced ? 0 : 0.65, ease: 'expo.inOut', overwrite: true }
    );
    gsap.fromTo(names[i], { yPercent: 40 * dir, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: reduced ? 0 : 0.45, ease: 'expo.out', overwrite: true });
    details[i].inert = false;
    gsap.to(details[i], { autoAlpha: 1, duration: reduced ? 0 : 0.25, overwrite: true });
  }

  const st = ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    onUpdate: (self) => go(Math.min(N - 1, Math.floor(self.progress * N)), self.isActive),
    onToggle: (self) => updateFloat(self.isActive),
  });
  go(Math.min(N - 1, Math.floor(st.progress * N)), st.isActive);

  // ---- hover: lufada de fumaça + detalhes ----
  function emitFrom(i, amount = 40) {
    if (!puff) return;
    const art = items[i].querySelector('.vt__art');
    const r = art.getBoundingClientRect();
    const s = stage.getBoundingClientRect();
    puff.burst(r.left - s.left + r.width / 2, r.top - s.top + r.height * 0.15, amount, r.width * 0.3);
  }
  if (puff) {
    items.forEach((item, i) => item.addEventListener('pointerenter', () => {
      if (i === current) emitFrom(i);
    }));
  }

  category.addEventListener('change', () => {
    const index = produtos.findIndex((product) => product.categoria === category.value);
    if (index < 0) return;
    const y = st.start + ((st.end - st.start) * (index + 0.5)) / N;
    window.__lenis.scrollTo(y, { immediate: true });
  });
}
