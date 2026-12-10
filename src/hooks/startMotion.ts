import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

export { gsap, Lenis, ScrollTrigger };

export function startMotion(root: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger);
  const lenis = new Lenis({ autoRaf: false, anchors: true });
  const tick = (seconds: number) => lenis.raf(seconds * 1000);
  const update = () => ScrollTrigger.update();
  const context = gsap.context(() => {
    gsap.utils.toArray<HTMLElement>('[data-reveal]', root).forEach((element) => {
      gsap.from(element, {
        opacity: 0,
        y: 12,
        duration: 0.45,
        scrollTrigger: { trigger: element, start: 'top 90%', once: true },
      });
    });
  }, root);

  lenis.on('scroll', update);
  gsap.ticker.add(tick);
  return () => {
    gsap.ticker.remove(tick);
    lenis.off('scroll', update);
    context.revert();
    lenis.destroy();
  };
}
