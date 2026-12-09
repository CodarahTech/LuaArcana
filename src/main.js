import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/300-italic.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/montserrat/300.css';
import '@fontsource/montserrat/400.css';
import '@fontsource/montserrat/500.css';
import './styles/base.css';

import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';

import { initLoader } from './sections/loader/loader.js';
import { initHero } from './sections/hero/hero.js';
import { initManifesto } from './sections/manifesto/manifesto.js';
import { initRituais } from './sections/rituais/rituais.js';
import { initVitrine } from './sections/vitrine/vitrine.js';
import { initTarot } from './sections/tarot/tarot.js';
import { initCristais } from './sections/cristais/cristais.js';
import { initMarquee } from './sections/marquee/marquee.js';
import { initCta } from './sections/cta/cta.js';

import { initCursor } from './lib/cursor.js';
import { createAmbient } from './lib/audio.js';
import { initMagnetic, initReveals, initCounters, initEclipses, initScrollMoon } from './lib/motion.js';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 820px), (pointer: coarse)').matches;
const ctx = { reduced, mobile };

// ---------- scroll suave ----------
history.scrollRestoration = 'manual';
window.scrollTo(0, 0);
const lenis = new Lenis({ lerp: reduced ? 1 : 0.085, smoothWheel: !reduced, wheelMultiplier: 0.9 });
window.__lenis = lenis;
lenis.stop();
lenis.on('scroll', ScrollTrigger.update);
gsap.ticker.add((t) => lenis.raf(t * 1000));
gsap.ticker.lagSmoothing(0);

// ---------- hero (a cena começa a ser montada já durante o loader) ----------
const hero = initHero(ctx);

// ---------- som ----------
const ambient = createAmbient();
const soundBtn = document.querySelector('[data-sound-toggle]');
const soundLabel = document.querySelector('[data-sound-label]');
function setSound(on) {
  if (on) ambient.play();
  else ambient.pause();
  soundBtn.setAttribute('aria-pressed', String(on));
  soundLabel.textContent = on ? 'Som ligado' : 'Som';
}
soundBtn.addEventListener('click', () => setSound(!ambient.playing));
ctx.ambient = ambient;

// ---------- menu ----------
const nav = document.querySelector('[data-nav]');
const burger = document.querySelector('[data-burger]');
const menu = document.getElementById('menu-principal');
const compactMenu = matchMedia('(max-width: 900px)');
function setMenu(open) {
  nav.classList.toggle('is-open', open);
  burger.setAttribute('aria-expanded', String(open));
  menu.inert = compactMenu.matches && !open;
}
setMenu(false);
compactMenu.addEventListener('change', () => setMenu(false));
burger.addEventListener('click', () => {
  const open = !nav.classList.contains('is-open');
  setMenu(open);
  if (open) menu.querySelector('a').focus({ preventScroll: true });
});
nav.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && nav.classList.contains('is-open')) {
    setMenu(false);
    burger.focus();
  }
});
menu.addEventListener('click', (event) => {
  if (compactMenu.matches && event.target.closest('a:not([data-scrollto])')) {
    setMenu(false);
    burger.focus();
  }
});
document.querySelectorAll('[data-scrollto]').forEach((a) =>
  a.addEventListener('click', (e) => {
    const id = a.getAttribute('href');
    if (!id?.startsWith('#')) return;
    e.preventDefault();
    const target = document.querySelector(id);
    if (!target) return;
    setMenu(false);
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    lenis.scrollTo(id === '#topo' ? 0 : target, { duration: 0.85, immediate: reduced });
  })
);

// ---------- pronto para entrar? ----------
const ready = Promise.all([
  document.fonts.ready,
  new Promise((resolve) => requestAnimationFrame(resolve))
    .then(() => hero.compile())
    .catch((error) => console.warn('Pré-compilação da cena 3D indisponível.', error)),
]).then(() => {
  // seções montadas depois das fontes (para o split de texto medir certo)
  initManifesto(ctx);
  initRituais(ctx);
  initVitrine(ctx);
  initTarot(ctx);
  initCristais(ctx);
  initMarquee(ctx, lenis);
  initCta(ctx);
  initReveals(document, reduced);
  initCounters();
  initEclipses(document, reduced);
  initMagnetic();
  initScrollMoon();
  ScrollTrigger.refresh();
});

initCursor(ctx);
initMagnetic(document.getElementById('loader'));

initLoader({
  ready,
  reduced,
  moonTarget: () => hero.moonScreen(),
  onEnter: (withSound) => {
    if (withSound) setSound(true);
    if (mobile && !reduced) hero.enableGyro();
  },
  onReveal: () => hero.intro(),
}).then(() => {
  lenis.start();
  ScrollTrigger.refresh();
});
