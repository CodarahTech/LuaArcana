import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { CATALOGO_URL, WHATSAPP } from '../../data/produtos.js';
import { ringSVG } from '../../lib/moonRing.js';
import './cta.css';

const INSTAGRAM = 'https://instagram.com/'; // PLACEHOLDER: trocar pelo @ real da Lua Arcana
const INSTAGRAM_HANDLE = '@luaarcana'; // PLACEHOLDER

/** CTA final: uma lua cheia enorme nasce de baixo da tela com o scroll. */
export function initCta() {
  const root = document.querySelector('[data-cta]');
  root.innerHTML = `
    <div class="cta__sticky">
      <div class="cta__stars" aria-hidden="true"></div>
      <div class="cta__moon" data-cta-moon>
        <div class="cta__moon-halo"></div>
        <div class="cta__moon-disk"></div>
        <div class="cta__moon-ring">${ringSVG({ gradient: true, strokeScale: 0.7 })}</div>
      </div>
      <div class="cta__content">
        <p class="eyebrow" data-cta-el>Catálogo completo no WhatsApp</p>
        <h2 class="cta__title" data-cta-title>Sua próxima intenção <em>começa aqui.</em></h2>
        <div class="cta__actions" data-cta-el>
          <a class="btn btn--solid btn--xl" href="${CATALOGO_URL}" target="_blank" rel="noopener" data-magnetic><span class="btn__inner">Ver catálogo completo</span></a>
          <a class="btn" href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener" data-magnetic><span class="btn__inner">Falar no WhatsApp</span></a>
        </div>
      </div>
    </div>
  `;

  const footer = document.querySelector('[data-footer]');
  footer.innerHTML = `
    <div class="ft__top">
      <img src="${new URL('../../../assets/logo/logo-horizontal-clara.svg', import.meta.url).href}" alt="Lua Arcana · Incensos e Incensários" class="ft__logo" />
      <nav class="ft__links">
        <a href="${INSTAGRAM}" target="_blank" rel="noopener">Instagram <span>${INSTAGRAM_HANDLE}</span></a>
        <a href="${CATALOGO_URL}" target="_blank" rel="noopener">Catálogo</a>
        <a href="https://wa.me/${WHATSAPP}" target="_blank" rel="noopener">WhatsApp</a>
      </nav>
    </div>
    <div class="ft__bottom">
      <p><em>Feito sob a luz da lua.</em></p>
      <p>© ${new Date().getFullYear()} Lua Arcana · Incensos e Incensários</p>
    </div>
  `;

  const moon = root.querySelector('[data-cta-moon]');
  const ring = root.querySelector('.cta__moon-ring svg');
  gsap.fromTo(
    moon,
    { yPercent: 62, scale: 0.8 },
    {
      yPercent: 4,
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom bottom', scrub: true },
    }
  );
  gsap.to(ring, { rotate: 120, ease: 'none', scrollTrigger: { trigger: root, start: 'top bottom', end: 'bottom bottom', scrub: true } });

  const tl = gsap.timeline({ scrollTrigger: { trigger: root, start: '35% bottom', end: '75% bottom', scrub: 1 } });
  tl.from(root.querySelectorAll('[data-cta-title], [data-cta-el]'), { y: 80, autoAlpha: 0, stagger: 0.2, ease: 'power3.out' });
}
