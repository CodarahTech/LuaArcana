import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { createHeroScene } from './heroScene.js';
import { ringSVG } from '../../lib/moonRing.js';
import { moonPhaseToday } from '../../lib/moonPhase.js';
import './hero.css';

const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

export function initHero({ mobile, reduced }) {
  const root = document.querySelector('[data-hero]');
  const canvas = root.querySelector('[data-hero-canvas]');
  let api;
  try {
    api = createHeroScene(canvas, { mobile, reduced });
  } catch (error) {
    root.classList.add('hero--static');
    console.warn('Cena 3D do início indisponível.', error);
  }

  // fase real da lua hoje, no sobretítulo
  const today = moonPhaseToday();
  root.querySelector('[data-hero-eyebrow]').textContent = `Hoje no céu · ${today.name}`;

  root.querySelector('[data-discover-ring]').innerHTML = ringSVG({ gradient: true, spikes: false, strokeScale: 2.6 });

  const title = root.querySelector('[data-hero-title]');
  const sub = root.querySelector('[data-hero-sub]');
  const phrase = root.querySelector('[data-hero-phrase]');
  const eyebrow = root.querySelector('[data-hero-eyebrow]');
  const discover = root.querySelector('[data-hero-discover]');
  const caption = root.querySelector('[data-hero-caption]');
  const hint = root.querySelector('[data-hero-hint]');
  const eclipse = root.querySelector('[data-hero-eclipse]');
  const content = root.querySelector('.hero__content');

  gsap.set([eyebrow, sub, phrase, discover, hint], { autoAlpha: 0 });
  gsap.set(title, { autoAlpha: 0 });
  gsap.set(caption, { autoAlpha: 0 });

  // ---- loop de render: só quando o hero está visível ----
  let visible = true;
  const tick = () => visible && api?.frame();
  if (api) gsap.ticker.add(tick);
  ScrollTrigger.create({
    trigger: root,
    start: 'top bottom',
    end: 'bottom top',
    onToggle: (self) => {
      visible = self.isActive;
      if (api) api.state.running = visible;
    },
  });

  // ---- scroll: fumaça desenha o anel e se desfaz; eclipse fecha a cena ----
  let captionShown = false;
  ScrollTrigger.create({
    trigger: root,
    start: 'top top',
    end: 'bottom bottom',
    scrub: true,
    onUpdate: (self) => {
      const p = self.progress;
      if (api) {
        api.state.progress = p;
        api.state.form = smooth(0.08, 0.34, p) * (1 - smooth(0.58, 0.78, p));
        api.state.dissolve = smooth(0.56, 0.84, p);
      }
      gsap.set(content, { autoAlpha: 1 - smooth(0.0, 0.12, p), y: -p * 160 });
      gsap.set([discover, hint], { autoAlpha: entered ? 1 - smooth(0, 0.04, p) : 0 });
      const cIn = smooth(0.24, 0.36, p) * (1 - smooth(0.6, 0.7, p));
      gsap.set(caption, { autoAlpha: cIn, y: (1 - cIn) * 20 });
      if (cIn > 0.2 && !captionShown) captionShown = true;
      // eclipse
      const e = smooth(0.8, 1.0, p);
      const pos = api?.ringScreen() ?? { x: innerWidth * 0.5, y: innerHeight * 0.38 };
      gsap.set(eclipse, { x: pos.x, y: pos.y, scale: e, autoAlpha: e > 0.001 ? 1 : 0 });
    },
  });

  // ---- giroscópio no celular (permissão pedida no clique de entrada) ----
  function enableGyro() {
    if (!api) return;
    const handler = (ev) => {
      if (ev.gamma == null) return;
      api.setGyro(Math.max(-1, Math.min(1, ev.gamma / 25)), Math.max(-1, Math.min(1, (ev.beta - 45) / 25)));
    };
    const D = window.DeviceOrientationEvent;
    if (!D) return;
    if (typeof D.requestPermission === 'function') {
      D.requestPermission().then((s) => s === 'granted' && window.addEventListener('deviceorientation', handler)).catch(() => {});
    } else {
      window.addEventListener('deviceorientation', handler);
    }
  }

  let entered = false;

  // ---- entrada ----
  function intro() {
    entered = true;
    const split = SplitText.create(title, { type: 'chars', charsClass: 'hero__char' });
    // degradê contínuo atravessando as letras (cada letra recorta a sua fatia)
    const tw = title.getBoundingClientRect();
    split.chars.forEach((c) => {
      const r = c.getBoundingClientRect();
      c.style.backgroundSize = `${tw.width}px ${tw.height}px`;
      c.style.backgroundPosition = `${tw.left - r.left}px ${tw.top - r.top}px`;
    });
    gsap.set(title, { autoAlpha: 1 });
    const tl = gsap.timeline();
    if (api) {
      tl.to(api.uIntro, { value: 1, duration: 2.6, ease: 'power2.inOut' }, 0)
        .to(api.state, { heat: 1, duration: 2.2, ease: 'power2.in' }, 0.9);
    }
    tl.from(
        split.chars,
        {
          yPercent: 120,
          rotateX: -80,
          opacity: 0,
          filter: 'blur(12px)',
          duration: 1.8,
          ease: 'expo.out',
          stagger: { each: 0.06, from: 'center' },
        },
        1.4
      )
      .to(eyebrow, { autoAlpha: 1, duration: 1.2, ease: 'power3.out' }, 1.9)
      .fromTo(sub, { autoAlpha: 0, letterSpacing: '0.9em' }, { autoAlpha: 1, letterSpacing: '0.55em', duration: 2, ease: 'expo.out' }, 2.0)
      .fromTo(phrase, { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 1.4, ease: 'power3.out' }, 2.4)
      .to([discover, hint], { autoAlpha: 1, duration: 1.2, stagger: 0.2 }, 2.9)
      .from('[data-nav]', { y: -40, autoAlpha: 0, duration: 1.2, ease: 'expo.out' }, 2.2)
      .from('[data-scroll-moon]', { x: 40, autoAlpha: 0, duration: 1.2, ease: 'expo.out' }, 2.6);
    return tl;
  }

  return {
    api,
    intro,
    enableGyro,
    moonScreen: () => api?.moonScreen() ?? { x: innerWidth * 0.5, y: innerHeight * 0.38, r: Math.min(innerWidth, innerHeight) * 0.16 },
    compile: () => api?.compile(),
  };
}
