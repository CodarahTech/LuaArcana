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
          <button type="button" class="tc" data-tc="${i}" aria-label="Tirar carta ${i + 1}">
            <span class="tc__inner" aria-hidden="true">
              <span class="tc__face tc__face--front">${frontSVG(c)}</span>
              <span class="tc__face tc__face--back"><span class="tc__back-ring">${ringSVG({ gradient: true, strokeScale: 1.4 })}</span></span>
            </span>
          </button>`
          )
          .join('')}
      </div>
    </div>
    <aside class="tr__reveal" data-tr-reveal aria-live="polite">
      <p class="eyebrow" data-tr-num></p>
      <h3 class="tr__card-name" tabindex="-1" data-tr-name></h3>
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

  const stage = root.querySelector('[data-tr-stage]');
  const title = root.querySelector('[data-tr-title]');
  const cards = [...root.querySelectorAll('[data-tc]')];
  const inners = cards.map((c) => c.querySelector('.tc__inner'));
  const reveal = root.querySelector('[data-tr-reveal]');
  const drawBtn = root.querySelector('[data-tr-draw]');
  const againBtn = root.querySelector('[data-tr-again]');
  const cardName = reveal.querySelector('[data-tr-name]');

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
  function home(i) {
    const { w, h } = spread();
    const L = layout[i];
    const sx = mobile ? 0.9 : 1;
    return {
      x: L.ax * w * sx,
      y: L.ay * h,
      z: L.z,
      rotationX: 0,
      rotationZ: L.rz,
      opacity: 1,
      scale: 1,
    };
  }
  gsap.set(cards, { x: (i) => home(i).x, y: (i) => home(i).y, z: (i) => layout[i].z, rotationZ: (i) => layout[i].rz });
  gsap.set(inners, { rotationY: (i) => layout[i].ry });

  // flutuação + giro lento
  const idle = [];
  function startIdle() {
    if (reduced || idle.length || busy || drawn) return;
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

  // ---- parallax de mouse na cena ----
  let busy = false;
  let drawn = false;

  const rx = gsap.quickTo(stage, 'rotationX', { duration: 1.2, ease: 'power3.out' });
  const ry = gsap.quickTo(stage, 'rotationY', { duration: 1.2, ease: 'power3.out' });
  root.addEventListener('pointermove', (e) => {
    if (reduced || mobile || busy || drawn) return;
    const nx = e.clientX / innerWidth - 0.5;
    const ny = e.clientY / innerHeight - 0.5;
    ry(nx * 14);
    rx(-ny * 10);
  });

  // entrada com scroll: as cartas vêm do fundo
  const entrance = reduced ? null : gsap.from(cards, {
    z: -1600,
    opacity: 0,
    duration: 2,
    ease: 'expo.out',
    stagger: 0.06,
    scrollTrigger: { trigger: root, start: 'top 60%' },
  });

  // ---- tirar a carta ----
  function draw(forced) {
    if (busy) return;
    busy = true;
    const isRedraw = drawn;
    const moveFocus = root.contains(document.activeElement);
    stopIdle();
    entrance?.scrollTrigger?.kill(false, true);
    entrance?.kill();
    title.inert = true;
    reveal.inert = true;
    cards.forEach((card) => { card.disabled = true; });
    const chosen = forced ?? Math.floor(Math.random() * cards.length);
    const c = cartas[chosen];
    const p = byId[c.incenso];
    ambient?.playing && ambient.chime(220);

    const duration = (seconds) => reduced ? Math.min(seconds, 0.2) : seconds;
    const tl = gsap.timeline({
      onComplete: () => {
        busy = false;
        reveal.inert = false;
        if (moveFocus && (document.activeElement === document.body || root.contains(document.activeElement))) {
          cardName.focus({ preventScroll: true });
        }
      },
    });
    tl.to(stage, { rotationX: 0, rotationY: 0, duration: duration(0.55), overwrite: true }, 0);
    if (isRedraw) {
      tl.to(reveal, { autoAlpha: 0, duration: duration(0.3) }, 0)
        .call(() => {
          root.classList.remove('is-revealed');
          cards.forEach((card) => card.classList.remove('is-chosen'));
        });
      cards.forEach((card, i) => {
        tl.to(card, { ...home(i), duration: duration(0.6), ease: 'power2.inOut' }, 'return');
        tl.to(inners[i], { rotationY: layout[i].ry, duration: duration(0.6), ease: 'power2.inOut' }, 'return');
      });
    } else {
      tl.to(title, { autoAlpha: 0, scale: 0.85, z: -300, duration: duration(0.6), ease: 'power3.in' }, 0);
    }
    tl.addLabel('shuffle');

    // redemoinho
    const spin = { t: 0 };
    const base = cards.map((_, i) => (i / cards.length) * Math.PI * 2);
    const R = Math.min(innerWidth, innerHeight) * (mobile ? 0.34 : 0.3);
    const setCards = cards.map((card) => ({
      x: gsap.quickSetter(card, 'x', 'px'),
      y: gsap.quickSetter(card, 'y', 'px'),
      z: gsap.quickSetter(card, 'z', 'px'),
      rotation: gsap.quickSetter(card, 'rotationZ', 'deg'),
    }));
    tl.set(cards, { opacity: 1 }, 'shuffle');
    tl.to(inners, { rotationY: () => 180 * Math.round(Math.random()) + 360, duration: duration(1.5), ease: 'power2.inOut' }, 'shuffle');
    tl.to(spin, {
      t: 1,
      duration: reduced ? 0.25 : 1.55,
      ease: 'power2.inOut',
      onUpdate: () => {
        const turn = spin.t * Math.PI * 5;
        const r = R * (1 - Math.sin(spin.t * Math.PI) * 0.45);
        setCards.forEach((set, i) => {
          const a = base[i] + turn;
          set.x(Math.cos(a) * r);
          set.y(Math.sin(a) * r * 0.55);
          set.z(Math.sin(a) * 200 - 100);
          set.rotation((a * 180) / Math.PI + 90);
        });
      },
    }, 'shuffle');
    // a escolhida vem para frente e vira
    const targetX = mobile ? 0 : -innerWidth * 0.17;
    const targetY = mobile ? -innerHeight * 0.18 : 0;
    tl.addLabel('flip');
    cards.forEach((card, i) => {
      if (i === chosen) return;
      const a = base[i] + Math.PI * 5;
      tl.to(card, { x: Math.cos(a) * R * 1.8, y: Math.sin(a) * R, z: -900, rotationZ: 0, opacity: 0.25, duration: duration(0.85), ease: 'expo.out' }, 'flip');
    });
    tl.set(inners[chosen], { rotationY: 0 }, 'flip')
      .to(cards[chosen], { x: targetX, y: targetY, z: 320, rotationZ: 0, rotationX: 0, scale: mobile ? 1 : 1.15, duration: duration(0.85), ease: 'expo.inOut' }, 'flip')
      .to(inners[chosen], { rotationY: 180, duration: duration(0.85), ease: 'expo.inOut' }, 'flip')
      .addLabel('result')
      .call(() => {
        cards[chosen].classList.add('is-chosen');
        root.querySelector('[data-tr-num]').textContent = `Arcano ${c.numero}`;
        cardName.textContent = c.nome;
        root.querySelector('[data-tr-msg]').textContent = c.mensagem;
        root.querySelector('[data-tr-incense]').textContent = p.nome;
        root.querySelector('[data-tr-notes]').textContent = p.notas.join(' · ');
        root.querySelector('[data-tr-cta]').href = whatsLink(`Olá! Tirei a carta ${c.nome} no site da Lua Arcana e quero o ritual com ${p.nome}.`);
        root.classList.add('is-revealed');
      }, [], 'result')
      .fromTo(reveal, { autoAlpha: 0, y: reduced ? 0 : 16 }, { autoAlpha: 1, y: 0, duration: duration(0.45), ease: 'power2.out', immediateRender: false }, 'result');
    drawn = true;
  }

  gsap.set(reveal, { autoAlpha: 0 });
  reveal.inert = true;
  drawBtn.addEventListener('click', () => draw());
  cards.forEach((card, i) => card.addEventListener('click', () => draw(i)));
  againBtn.addEventListener('click', () => draw());

  addEventListener('resize', () => {
    if (drawn || busy) return;
    cards.forEach((card, i) => gsap.set(card, { x: home(i).x, y: home(i).y }));
  });

  // pausa a flutuação fora da tela
  ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      if (self.isActive) {
        startIdle();
        idle.forEach((tween) => tween.resume());
      } else {
        idle.forEach((tween) => tween.pause());
      }
    },
  });
}
