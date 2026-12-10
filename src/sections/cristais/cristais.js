import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { cristais, combinacoes } from '../../data/cristais.js';
import { produtos } from '../../data/produtos.js';
import { createCrystalViewer } from './crystalViewer.js';
import './cristais.css';

const byId = Object.fromEntries(produtos.map((p) => [p.id, p]));

/** Cristais (Cominvi): caverna azul, tabela periódica mística, cristal 3D girando ao lado. */
export function initCristais({ reduced, mobile }) {
  const root = document.querySelector('[data-cristais]');
  root.innerHTML = `
    <div class="cr__cave" data-eclipse="phase">
      <div class="cr__rays" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
      <canvas class="cr__dust" data-cr-dust></canvas>

      <header class="cr__head">
        <p class="eyebrow">Cristais</p>
        <h2 class="section-title" data-reveal="lines">Tabela periódica<br/><em>mística</em></h2>
        <p class="section-lead" data-reveal="fade">Pedra e fumaça trabalham juntas. Selecione um cristal para ver seus detalhes.</p>
      </header>

      <div class="cr__layout">
        <div class="cr__table" role="group" aria-label="Cristais">
          ${cristais
            .map(
              (c, i) => `
            <button type="button" class="cr__el" aria-pressed="${i === 0}" data-cr="${i}" style="--c:${c.cor}">
              <span class="cr__n">${String(c.n).padStart(2, '0')}</span>
              <span class="cr__mohs">${c.dureza}</span>
              <span class="cr__sym">${c.simbolo}</span>
              <span class="cr__name">${c.nome}</span>
              <span class="cr__energy">${c.energia}</span>
            </button>`
            )
            .join('')}
        </div>

        <aside class="cr__viewer">
          <div class="cr__canvas-wrap">
            <canvas class="cr__canvas" data-cr-canvas></canvas>
            <div class="cr__halo" data-cr-halo></div>
          </div>
          <div class="cr__detail">
            <p class="cr__big"><span data-cr-sym>Am</span><small data-cr-n>01</small></p>
            <h3 data-cr-name>Ametista</h3>
            <p class="cr__en" data-cr-energy></p>
            <dl>
              <div><dt>Chakra</dt><dd data-cr-chakra></dd></div>
              <div><dt>Dureza</dt><dd data-cr-mohs></dd></div>
              <div><dt>Com o incenso</dt><dd data-cr-inc></dd></div>
            </dl>
          </div>
        </aside>
      </div>

      <div class="cr__acc">
        <p class="eyebrow">Como combinar cristal + incenso</p>
        ${combinacoes
          .map(
            (c, i) => `
          <div class="acc ${i === 0 ? 'is-open' : ''}">
            <button class="acc__btn" aria-expanded="${i === 0}"><span class="acc__num">0${i + 1}</span><span>${c.titulo}</span><i class="acc__ico"></i></button>
            <div class="acc__body"><p>${c.texto}</p></div>
          </div>`
          )
          .join('')}
      </div>
    </div>
  `;

  // ---- visualizador 3D ----
  const canvas3d = root.querySelector('[data-cr-canvas]');
  let viewer;
  let viewerAttempted = false;
  const els = [...root.querySelectorAll('[data-cr]')];
  const halo = root.querySelector('[data-cr-halo]');
  const q = (s) => root.querySelector(s);
  let current = -1;
  function select(i) {
    if (i === current) return;
    current = i;
    const c = cristais[i];
    els.forEach((button, k) => {
      button.classList.toggle('is-active', k === i);
      button.setAttribute('aria-pressed', String(k === i));
    });
    viewer?.set(c);
    halo.style.background = `radial-gradient(closest-side, ${c.cor}55, transparent 70%)`;
    q('[data-cr-sym]').textContent = c.simbolo;
    q('[data-cr-n]').textContent = String(c.n).padStart(2, '0');
    q('[data-cr-name]').textContent = c.nome;
    q('[data-cr-energy]').textContent = c.energia;
    q('[data-cr-chakra]').textContent = c.chakra;
    q('[data-cr-mohs]').textContent = `${c.dureza} Mohs`;
    q('[data-cr-inc]').textContent = byId[c.incenso]?.nome ?? '';
    gsap.fromTo(root.querySelector('.cr__detail').children, { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.7, stagger: 0.04, ease: 'expo.out', overwrite: true });
  }
  els.forEach((e, i) => {
    e.addEventListener('pointerenter', () => select(i));
    e.addEventListener('click', () => select(i));
  });
  // luz que segue o cursor dentro do bloco
  els.forEach((e) =>
    e.addEventListener('pointermove', (ev) => {
      const r = e.getBoundingClientRect();
      e.style.setProperty('--mx', `${ev.clientX - r.left}px`);
      e.style.setProperty('--my', `${ev.clientY - r.top}px`);
    })
  );
  select(0);

  const visibility = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || viewerAttempted) return;
    viewerAttempted = true;
    visibility.disconnect();
    try {
      viewer = createCrystalViewer(canvas3d, { mobile });
      viewer.set(cristais[current]);
      ScrollTrigger.create({
        trigger: canvas3d,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: ({ isActive }) => {
          viewer.state.running = isActive;
          if (isActive) gsap.ticker.add(viewer.frame);
          else gsap.ticker.remove(viewer.frame);
        },
      });
    } catch (error) {
      console.warn('Visualizador 3D dos cristais indisponível.', error);
      canvas3d.hidden = true;
    }
  }, { rootMargin: '200px 0px' });
  visibility.observe(canvas3d);

  // blocos entram em cascata
  gsap.from(els, {
    opacity: 0,
    y: 40,
    scale: 0.94,
    duration: 1.1,
    ease: 'expo.out',
    stagger: { each: 0.05, grid: 'auto', from: 'start' },
    scrollTrigger: { trigger: root.querySelector('.cr__table'), start: 'top 80%' },
  });

  // ---- accordion ----
  root.querySelectorAll('.acc').forEach((acc) => {
    const btn = acc.querySelector('.acc__btn');
    const body = acc.querySelector('.acc__body');
    if (acc.classList.contains('is-open')) body.style.height = 'auto';
    btn.addEventListener('click', () => {
      const open = !acc.classList.contains('is-open');
      acc.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
      gsap.to(body, { height: open ? 'auto' : 0, duration: 0.7, ease: 'expo.out', onComplete: () => ScrollTrigger.refresh() });
    });
  });

  // ---- poeira na luz ----
  const canvas = root.querySelector('[data-cr-dust]');
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 2);
  let W = 0, H = 0, active = false;
  const N = reduced ? 30 : mobile ? 70 : 160;
  const dust = Array.from({ length: N }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.4 + 0.3, s: Math.random() * 0.006 + 0.002, ph: Math.random() * 6 }));
  const size = () => {
    W = canvas.clientWidth; H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
  };
  size();
  addEventListener('resize', size);
  ScrollTrigger.create({ trigger: root, start: 'top bottom', end: 'bottom top', onToggle: (s) => { active = s.isActive; if (active) size(); } });
  gsap.ticker.add((t, dtMs) => {
    if (!active) return;
    const dt = dtMs / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const d of dust) {
      d.y -= d.s * dt * 3;
      d.x += Math.sin(t * 0.3 + d.ph) * 0.0004;
      if (d.y < -0.02) d.y = 1.02;
      // mais brilho dentro dos feixes de luz (diagonal)
      const beam = Math.max(0, Math.sin((d.x * 3 - d.y * 1.4) * Math.PI + 0.6));
      const a = 0.1 + beam * 0.6 * (0.6 + 0.4 * Math.sin(t * 2 + d.ph));
      ctx.fillStyle = `rgba(150,195,235,${a})`;
      ctx.beginPath();
      ctx.arc(d.x * W, d.y * H, d.r, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}
