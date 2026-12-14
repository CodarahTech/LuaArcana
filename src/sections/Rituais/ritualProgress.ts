import { useEffect, useRef, useState } from 'react';
import { useQuality } from '../../app/quality';
import { fases } from '../../data/fases';

export const ritualSteps = ['ritual-nova', 'ritual-crescente', 'ritual-cheia', 'ritual-minguante'] as const;
const lastPhase = fases.length - 1;

export function useRitualPhase() {
  const quality = useQuality();
  const [turn, setTurn] = useState(0);
  const [animate, setAnimate] = useState(false);
  const selecting = useRef(false);
  const selectTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const section = document.getElementById('rituais');
    if (!section) {return;}
    let rafId = 0;
    const update = () => {
      const distance = Math.max(1, section.offsetHeight - window.innerHeight);
      const fraction = Math.max(0, Math.min(1, -section.getBoundingClientRect().top / distance));
      setTurn(fraction);
      if (!selecting.current) {setAnimate(false);}
    };
    const schedule = () => {
      if (rafId !== 0) {return;}
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        update();
      });
    };
    window.addEventListener('scroll', schedule, { passive: true });
    update();
    return () => {
      window.removeEventListener('scroll', schedule);
      if (rafId !== 0) {window.cancelAnimationFrame(rafId);}
      window.clearTimeout(selectTimer.current);
    };
  }, []);

  function selectLocal(index: number) {
    const section = document.getElementById('rituais');
    const step = ritualSteps[index];
    if (!section || !step) {return;}
    const distance = Math.max(1, section.offsetHeight - window.innerHeight);
    const top = section.getBoundingClientRect().top + window.scrollY + distance * index / lastPhase;
    selecting.current = true;
    setAnimate(quality !== 'baixo');
    history.pushState(null, '', '#' + step);
    void import('../../hooks/startMotion').then(({ getLenis }) => {
      const lenis = getLenis();
      if (lenis) {lenis.scrollTo(top, { duration: 1 });}
      else {window.scrollTo({ top, behavior: 'smooth' });}
    });
    window.clearTimeout(selectTimer.current);
    selectTimer.current = window.setTimeout(() => { selecting.current = false; }, 1100);
  }

  const activeIndex = Math.min(lastPhase, Math.round(turn * lastPhase));
  const illumination = 0.5 - 0.5 * Math.cos((turn * 0.75 + 0.012) * Math.PI * 2);
  return { activeIndex, animate, selectLocal, turn, illumination };
}
