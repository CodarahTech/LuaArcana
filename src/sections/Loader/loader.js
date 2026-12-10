import gsap from 'gsap';
import { ringSVG } from '../../lib/moonRing.js';
import './loader.css';

/**
 * Loader: o anel de fases se desenha traço a traço enquanto o contador vai de 000% a 100%.
 * No fim, "Entrar com som" / "Entrar em silêncio". A transição expande o anel até virar a lua do hero.
 *
 * @param {object} o
 * @param {Promise} o.ready      resolve quando cena/fontes estão prontas
 * @param {Function} o.moonTarget  () => {x, y, r} posição da lua do hero na tela
 * @param {Function} o.onEnter   (withSound:boolean) => void  (chamado no clique)
 * @param {Function} o.onReveal  () => void  (início da revelação do hero)
 */
export function initLoader({ ready, moonTarget, onEnter, onReveal, reduced }) {
  const root = document.getElementById('loader');
  const bg = document.createElement('div');
  bg.className = 'loader__bg';
  root.prepend(bg);

  const ringWrap = root.querySelector('[data-loader-ring]');
  ringWrap.innerHTML = ringSVG({ gradient: true, strokeScale: 1.1 });
  const svg = ringWrap.querySelector('svg');
  const strokes = [...svg.querySelectorAll('.ring-stroke')];
  const extras = [...svg.querySelectorAll('.ring-dot, .ring-spike')];
  strokes.forEach((p) => {
    p.style.strokeDasharray = '1 1';
    p.style.strokeDashoffset = '1';
  });
  gsap.set(extras, { opacity: 0, scale: 0, transformOrigin: 'center', transformBox: 'fill-box' });

  const countEl = root.querySelector('[data-count]');
  const label = root.querySelector('[data-loader-label]');
  const enterWrap = root.querySelector('[data-enter-wrap]');
  const hint = root.querySelector('[data-enter-hint]');
  const buttons = [...root.querySelectorAll('[data-enter]')];
  gsap.set([enterWrap, hint], { autoAlpha: 0, y: 14 });

  const labels = ['Preparando o ritual', 'Acendendo a brasa', 'Chamando a lua', 'Quase lá'];

  let loaded = false;
  ready.then(() => (loaded = true));

  const prog = { v: 0 };
  const N = strokes.length;
  const draw = (p) => {
    for (let i = 0; i < N; i++) {
      const start = (i / N) * 0.72;
      const local = Math.min(1, Math.max(0, (p - start) / 0.28));
      strokes[i].style.strokeDashoffset = String(1 - local);
    }
    countEl.textContent = String(Math.round(p * 100)).padStart(3, '0');
    label.textContent = labels[Math.min(labels.length - 1, Math.floor(p * labels.length))];
  };

  return new Promise((resolve) => {
    // progresso: tempo mínimo + espera real do carregamento
    const tl = gsap.timeline();
    tl.to(prog, {
      v: 0.86,
      duration: reduced ? 1.2 : 2.6,
      ease: 'power2.inOut',
      onUpdate: () => draw(prog.v),
    });
    tl.add(() => {
      const finish = () =>
        gsap.to(prog, {
          v: 1,
          duration: 0.9,
          ease: 'power3.out',
          onUpdate: () => draw(prog.v),
          onComplete: showChoices,
        });
      if (loaded) finish();
      else ready.then(finish);
    });

    function showChoices() {
      label.textContent = 'Pronto';
      gsap.to(extras, { opacity: 1, scale: 1, duration: 0.8, stagger: 0.06, ease: 'back.out(2)' });
      gsap.to(svg, { rotate: 360, duration: 120, ease: 'none', repeat: -1, transformOrigin: '50% 50%' });
      gsap.to([enterWrap, hint], { autoAlpha: 1, y: 0, duration: 1, stagger: 0.12, ease: 'expo.out', delay: 0.2 });
      buttons.forEach((b) =>
        b.addEventListener('click', () => enter(b.dataset.enter === 'som'), { once: true })
      );
      // atalho de desenvolvimento: ?direto entra em silêncio automaticamente
      if (new URLSearchParams(location.search).has('direto')) setTimeout(() => enter(false), 200);
    }

    function enter(withSound) {
      if (buttons[0].disabled) return;
      buttons.forEach((b) => (b.disabled = true));
      onEnter?.(withSound);

      const m = moonTarget();
      const rect = ringWrap.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      // o anel externo ocupa 88% da caixa → escala para envolver a lua (com halo)
      const scale = (m.r * 1.45) / ((rect.width / 2) * 0.88);

      const mask = { x: cx, y: cy, hole: 0 };
      const applyMask = () => {
        root.style.setProperty('--mx', `${mask.x}px`);
        root.style.setProperty('--my', `${mask.y}px`);
        root.style.setProperty('--hole', `${mask.hole}px`);
      };
      applyMask();

      const out = gsap.timeline({
        onComplete: () => {
          gsap.killTweensOf(svg);
          root.remove();
          document.body.classList.remove('is-loading');
          resolve();
        },
      });
      out
        .to([enterWrap, hint, '.loader__meta'], { autoAlpha: 0, y: -10, duration: 0.5, ease: 'power2.in', stagger: 0.05 })
        .to(ringWrap, { scale: 0.86, duration: 0.5, ease: 'power2.inOut' }, 0)
        .add(() => onReveal?.(), 0.55)
        .to(
          ringWrap,
          { x: m.x - cx, y: m.y - cy, scale, duration: 1.9, ease: 'expo.inOut' },
          0.5
        )
        .to(mask, { x: m.x, y: m.y, duration: 1.9, ease: 'expo.inOut', onUpdate: applyMask }, 0.5)
        .to(mask, { hole: Math.hypot(innerWidth, innerHeight) * 1.1, duration: 2.1, ease: 'expo.inOut', onUpdate: applyMask }, 0.75)
        .to(svg.querySelectorAll('.ring-stroke'), { opacity: 0, duration: 1.1, stagger: { each: 0.02, from: 'random' }, ease: 'power2.in' }, 1.5)
        .to(extras, { opacity: 0, duration: 0.6 }, 1.6);
    }
  });
}
