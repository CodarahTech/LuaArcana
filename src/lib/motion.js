import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ringSVG, phasePath } from './moonRing.js';

/** Botões magnéticos: [data-magnetic] */
export function initMagnetic(scope = document) {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  scope.querySelectorAll('[data-magnetic]').forEach((el) => {
    if (el.__mag) return;
    el.__mag = true;
    const strength = parseFloat(el.dataset.magnetic) || 0.35;
    const qx = gsap.quickTo(el, 'x', { duration: 0.6, ease: 'power3.out' });
    const qy = gsap.quickTo(el, 'y', { duration: 0.6, ease: 'power3.out' });
    el.addEventListener('pointermove', (e) => {
      const r = el.getBoundingClientRect();
      const x = e.clientX - (r.left + r.width / 2);
      const y = e.clientY - (r.top + r.height / 2);
      qx(x * strength);
      qy(y * strength);
      el.style.setProperty('--hx', `${((e.clientX - r.left) / r.width) * 100}%`);
      el.style.setProperty('--hy', `${((e.clientY - r.top) / r.height) * 100}%`);
    });
    el.addEventListener('pointerleave', () => {
      gsap.to(el, { x: 0, y: 0, duration: 1.1, ease: 'elastic.out(1, 0.35)' });
    });
  });
}

/** Revelação de textos por linha / palavra: [data-reveal="lines|words"] */
export function initReveals(scope = document, reduced = false) {
  scope.querySelectorAll('[data-reveal]').forEach((el) => {
    if (el.__rev) return;
    el.__rev = true;
    const type = el.dataset.reveal;
    if (reduced) {
      gsap.from(el, { autoAlpha: 0, duration: 1, scrollTrigger: { trigger: el, start: 'top 85%' } });
      return;
    }
    if (type === 'fade') {
      gsap.from(el, { autoAlpha: 0, y: 30, duration: 1.4, ease: 'expo.out', scrollTrigger: { trigger: el, start: 'top 88%' } });
      return;
    }
    const split = SplitText.create(el, {
      type: type === 'words' ? 'words,lines' : 'lines',
      mask: 'lines',
      linesClass: 'split-line',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(type === 'words' ? self.words : self.lines, {
          yPercent: 115,
          rotate: 2,
          duration: 1.4,
          ease: 'expo.out',
          stagger: type === 'words' ? 0.04 : 0.1,
          scrollTrigger: { trigger: el, start: 'top 88%' },
        });
      },
    });
    el.__split = split;
  });
}

/** Números que contam: [data-count-to] */
export function initCounters(scope = document) {
  scope.querySelectorAll('[data-count-to]').forEach((el) => {
    const to = parseFloat(el.dataset.countTo);
    const suffix = el.dataset.suffix || '';
    const o = { v: 0 };
    gsap.to(o, {
      v: to,
      duration: 2.2,
      ease: 'power3.out',
      scrollTrigger: { trigger: el, start: 'top 85%' },
      onUpdate: () => (el.textContent = Math.round(o.v) + suffix),
    });
  });
}

/**
 * Transição de seção com máscara circular (eclipse): [data-eclipse]
 * A seção nasce de um círculo pequeno que cresce como a lua saindo da sombra.
 */
export function initEclipses(scope = document, reduced = false) {
  if (reduced) return;
  scope.querySelectorAll('[data-eclipse]').forEach((el) => {
    const mode = el.dataset.eclipse || 'circle';
    if (mode === 'phase') {
      // máscara em forma de fase: elipse que se abre de lado
      gsap.fromTo(
        el,
        { clipPath: 'ellipse(0% 70% at 100% 50%)' },
        {
          clipPath: 'ellipse(150% 150% at 50% 50%)',
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 10%', scrub: true },
        }
      );
    } else {
      gsap.fromTo(
        el,
        { clipPath: 'circle(8% at 50% 60%)' },
        {
          clipPath: 'circle(110% at 50% 50%)',
          ease: 'none',
          scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 5%', scrub: true },
        }
      );
    }
  });
}

/** Indicador de scroll lateral: o anel de fases vai "enchendo" com a página. */
export function initScrollMoon() {
  const host = document.querySelector('[data-scroll-moon]');
  host.innerHTML = ringSVG({ moonFills: true, center: true, spikes: false, strokeScale: 2.4 }) + '<span class="scroll-moon__pct">00</span>';
  const fills = [...host.querySelectorAll('.ring-moon-fill')];
  // ordem de preenchimento: da lua nova (crescentes no topo) dando a volta
  const center = host.querySelector('[data-center-phase]');
  const pct = host.querySelector('.scroll-moon__pct');
  const svg = host.querySelector('svg');
  let lastP = -1;
  const update = (p) => {
    if (Math.abs(p - lastP) < 0.002) return;
    lastP = p;
    const on = Math.round(p * fills.length);
    fills.forEach((f, i) => f.classList.toggle('is-on', i < on));
    center.setAttribute('d', phasePath(100, 100, 46, 0.02 + p * 0.48));
    pct.textContent = String(Math.round(p * 100)).padStart(2, '0');
    svg.style.transform = `rotate(${p * -180}deg)`;
  };
  ScrollTrigger.create({
    start: 0,
    end: 'max',
    onUpdate: (self) => update(self.progress),
  });
  update(0);
  host.addEventListener('click', () => window.__lenis?.scrollTo(0, { duration: 2.4 }));
}
