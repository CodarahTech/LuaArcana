import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cartas } from '../../data/cartas.js';
import { produtos, whatsLink } from '../../data/produtos.js';
import { ringSVG } from '../../lib/moonRing.js';
import { frontSVG, goldDefs } from './cardArt.js';
import './tarot.css';

const byId = Object.fromEntries(produtos.map((p) => [p.id, p]));

/** Tarot (Grail): cartas flutuando em 3D na frente e atrás do título; tire sua carta. */
export function initTarot({ reduced, mobile, ambient }) {
  const root = document.querySelector('[data-tarot]');
  const back = ringSVG({ gradient: true, strokeScale: 1.4 });
  root.innerHTML = `
    ${goldDefs}
    <div class="tr__bg" data-eclipse="circle"></div>
    <div class="tr__scene" data-tr-scene>
      <div class="tr__stage" data-tr-stage>
        <div class="tr__title-wrap" data-tr-title>
          <p class="eyebrow">Tarot Lua Arcana</p>
          <h2 class="tr__title">O que a lua<br/>tem pra <em>você?</em></h2>
          <button class="btn tr__draw" data-tr-draw data-magnetic><span class="btn__inner">Tirar minha carta</span></button>
        </div>
        ${cartas
          .map(
            (c, i) => `
          <div class="tc" data-tc="${i}" data-cursor>
            <div class="tc__inner">
              <div class="tc__face tc__face--front">${frontSVG(c)}</div>
              <div class="tc__face tc__face--back"><div class="tc__back-ring">${back}</div></div>
            </div>
          </div>`
          )
          .join('')}
      </div>
    </div>
    <aside class="tr__reveal" data-tr-reveal aria-live="polite">
      <p class="eyebrow" data-tr-num></p>
      <h3 class="tr__card-name" data-tr-name></h3>
      <p class="tr__msg" data-tr-msg></p>
      <div class="tr__rec">
        <span class="eyebrow">Incenso recomendado</span>
        <strong data-tr-incense></strong>
        <small data-tr-notes></small>
      </div>
      <div class="tr__actions">
        <a class="btn btn--solid" data-tr-cta data-magnetic target="_blank" rel="noopener"><span class="btn__inner">Quero esse ritual</span></a>
        <button class="btn" data-tr-again data-magnetic><span class="btn__inner">Tirar outra</span></button>
      </div>
    </aside>
  `;

  const scene = root.querySelector('[data-tr-scene]');
  const stage = root.querySelector('[data-tr-stage]');
  const title = root.querySelector('[data-tr-title]');
  const cards = [...root.querySelectorAll('[data-tc]')];
  const inners = cards.map((c) => c.querySelector('.tc__inner'));
  const reveal = root.querySelector('[data-tr-reveal]');
  const drawBtn = root.querySelector('[data-tr-draw]');

  // ---- posições flutuantes em profundidade (na frente e atrás do título) ----
  const spread = () => ({ w: innerWidth, h: innerHeight });
  const layout = cards.map((_, i) => {
    const front = i % 3 === 0; // 1/3 das cartas na frente do título
    const a = (i / cards.length) * Math.PI * 2 + 0.4;
    return {
      ax: Math.cos(a) * (0.36 + (i % 2) * 0.08),
      ay: Math.sin(a) * (0.3 + ((i + 1) % 2) * 0.06),
      z: front ? 120 + (i % 2) * 120 : -260 - (i % 4) * 160,
      ry: -40 + Math.random() * 80 + (i % 2 ? 180 : 0),
      rz: -14 + Math.random() * 28,
    };
  });
  function home(i, dur = 0) {
    const { w, h } = spread();
    const L = layout[i];
    const sx = mobile ? 0.9 : 1;
    const vars = {
      x: L.ax * w * sx,
      y: L.ay * h,
      z: L.z,
      rotationZ: L.rz,
      opacity: 1,
      scale: 1,
    };
    if (dur) gsap.to(cards[i], { ...vars, duration: dur, ease: 'expo.inOut' });
    else gsap.set(cards[i], vars);
    gsap.set(inners[i], { rotationY: L.ry });
  }
  cards.forEach((_, i) => home(i));

  // flutuação + giro lento
  const idle = [];
  function startIdle() {
    if (reduced) return;
    cards.forEach((c, i) => {
      idle.push(
        gsap.to(inners[i], { rotationY: `+=${i % 2 ? 360 : -360}`, duration: 26 + i * 2, ease: 'none', repeat: -1 }),
        gsap.to(c, { y: `+=${18 + (i % 3) * 8}`, rotationX: 8, duration: 3 + (i % 4) * 0.6, yoyo: true, repeat: -1, ease: 'sine.inOut' })
      );
    });
  }
  function stopIdle() {
    idle.forEach((t) => t.kill());
    idle.length = 0;
  }
  startIdle();

  // ---- parallax de mouse na cena ----
  const rx = gsap.quickTo(stage, 'rotationX', { duration: 1.2, ease: 'power3.out' });
  const ry = gsap.quickTo(stage, 'rotationY', { duration: 1.2, ease: 'power3.out' });
  root.addEventListener('pointermove', (e) => {
    if (reduced) return;
    const nx = e.clientX / innerWidth - 0.5;
    const ny = e.clientY / innerHeight - 0.5;
    ry(nx * 14);
    rx(-ny * 10);
  });

  // entrada com scroll: as cartas vêm do fundo
  gsap.from(cards, {
    z: -1600,
    opacity: 0,
    duration: 2,
    ease: 'expo.out',
    stagger: 0.06,
    scrollTrigger: { trigger: root, start: 'top 60%' },
  });

  // ---- tirar a carta ----
  let busy = false;
  let drawn = false;
  function draw(forced) {
    if (busy) return;
    busy = true;
    stopIdle();
    const chosen = forced ?? Math.floor(Math.random() * cards.length);
    const c = cartas[chosen];
    const p = byId[c.incenso];
    ambient?.playing && ambient.chime(220);

    gsap.to(title, { opacity: 0, scale: 0.85, z: -300, duration: 0.8, ease: 'power3.in', pointerEvents: 'none' });
    gsap.to(stage, { rotationX: 0, rotationY: 0, duration: 0.8 });

    // redemoinho
    const spin = { t: 0 };
    const base = cards.map((_, i) => (i / cards.length) * Math.PI * 2);
    const R = Math.min(innerWidth, innerHeight) * (mobile ? 0.34 : 0.3);
    cards.forEach((card, i) => gsap.to(inners[i], { rotationY: 180 * Math.round(Math.random()) + 360, duration: 1.8, ease: 'power2.inOut' }));
    const tl = gsap.timeline({ onComplete: () => (busy = false) });
    tl.to(spin, {
      t: 1,
      duration: reduced ? 0.6 : 2.4,
      ease: 'power2.inOut',
      onUpdate: () => {
        const turn = spin.t * Math.PI * 5;
        const r = R * (1 - Math.sin(spin.t * Math.PI) * 0.45);
        cards.forEach((card, i) => {
          const a = base[i] + turn;
          gsap.set(card, {
            x: Math.cos(a) * r,
            y: Math.sin(a) * r * 0.55,
            z: Math.sin(a) * 200 - 100,
            rotationZ: (a * 180) / Math.PI + 90,
            opacity: 1,
          });
        });
      },
    });
    // a escolhida vem para frente e vira
    const targetX = mobile ? 0 : -innerWidth * 0.17;
    const targetY = mobile ? -innerHeight * 0.18 : 0;
    tl.add(() => {
      cards.forEach((card, i) => {
        if (i === chosen) return;
        const a = base[i] + Math.PI * 5;
        gsap.to(card, { x: Math.cos(a) * R * 1.8, y: Math.sin(a) * R, z: -900, rotationZ: 0, opacity: 0.25, duration: 1.4, ease: 'expo.out' });
      });
    })
      .set(inners[chosen], { rotationY: 0 })
      .to(cards[chosen], { x: targetX, y: targetY, z: 320, rotationZ: 0, rotationX: 0, scale: mobile ? 1 : 1.15, duration: 1.4, ease: 'expo.inOut' }, '<')
      .to(inners[chosen], { rotationY: 180, duration: 1.4, ease: 'expo.inOut' }, '-=0.4')
      .add(() => cards[chosen].classList.add('is-chosen'), '<0.5')
      .add(() => {
        root.querySelector('[data-tr-num]').textContent = `Arcano ${c.numero}`;
        root.querySelector('[data-tr-name]').textContent = c.nome;
        root.querySelector('[data-tr-msg]').textContent = c.mensagem;
        root.querySelector('[data-tr-incense]').textContent = p.nome;
        root.querySelector('[data-tr-notes]').textContent = p.notas.join(' · ');
        root.querySelector('[data-tr-cta]').href = whatsLink(`Olá! Tirei a carta ${c.nome} no site da Lua Arcana e quero o ritual com ${p.nome}.`);
        root.classList.add('is-revealed');
        gsap.fromTo(reveal.children, { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.08, ease: 'expo.out' });
        gsap.set(reveal, { autoAlpha: 1 });
      }, '-=0.5');
    drawn = chosen;
  }

  function reset() {
    if (busy) return;
    root.classList.remove('is-revealed');
    cards.forEach((c) => c.classList.remove('is-chosen'));
    gsap.to(reveal, { autoAlpha: 0, duration: 0.4 });
    gsap.to(title, { opacity: 1, scale: 1, z: 0, duration: 1.2, ease: 'expo.out', pointerEvents: 'auto' });
    cards.forEach((_, i) => {
      home(i, 1.4);
      gsap.set(cards[i], { scale: 1 });
    });
    setTimeout(startIdle, 1400);
    drawn = false;
  }

  gsap.set(reveal, { autoAlpha: 0 });
  drawBtn.addEventListener('click', () => draw());
  cards.forEach((c, i) => c.addEventListener('click', () => (drawn === false ? draw(i) : null)));
  root.querySelector('[data-tr-again]').addEventListener('click', () => {
    reset();
    setTimeout(() => draw(), 1500);
  });

  addEventListener('resize', () => {
    if (drawn === false && !busy) cards.forEach((_, i) => home(i));
  });

  // pausa a flutuação fora da tela
  ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (s) => idle.forEach((t) => (s.isActive ? t.resume() : t.pause())),
  });
}
