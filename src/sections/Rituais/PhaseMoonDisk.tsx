import { useEffect, useRef, useState } from 'react';
import { useQuality } from '../../app/quality';
import { bindMoonFrames, moonImage } from './moonFrames';
import styles from './Rituais.module.scss';

export function PhaseMoonDisk({ frame, animate }: { readonly frame: number; readonly animate: boolean }) {
  const quality = useQuality();
  const [initialFrame] = useState(frame);
  const layersRef = useRef<HTMLDivElement>(null);
  const initialRef = useRef<HTMLImageElement>(null);
  const sweepRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<ReturnType<typeof bindMoonFrames> | null>(null);
  const prevFrameRef = useRef(frame);
  const sweepAnimRef = useRef<Animation | null>(null);

  useEffect(() => {
    if (!layersRef.current || typeof initialRef.current?.decode !== 'function') {
      return;
    }

    const controller = bindMoonFrames(layersRef.current, initialRef.current, initialFrame);
    controllerRef.current = controller;
    return () => {
      controller.dispose();
      controllerRef.current = null;
      sweepAnimRef.current?.cancel();
    };
  }, [initialFrame]);

  useEffect(() => {
    const prev = prevFrameRef.current;
    prevFrameRef.current = frame;
    const changed = frame !== prev;
    const allowMotion = quality !== 'baixo';
    controllerRef.current?.show(frame, allowMotion && (animate || changed));

    if (!allowMotion) {
      sweepAnimRef.current?.cancel();
      sweepAnimRef.current = null;
      return;
    }
    if (!changed) {
      return;
    }
    const sweep = sweepRef.current;
    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!sweep || reduced || typeof sweep.animate !== 'function') {
      return;
    }

    let dir = -1;
    if (frame > prev) {
      dir = 1;
    }
    sweepAnimRef.current?.cancel();
    sweepAnimRef.current = sweep.animate(
      [
        { opacity: 0, transform: `translateX(${dir * -85}%)` },
        { opacity: 0.85, transform: 'translateX(0%)' },
        { opacity: 0, transform: `translateX(${dir * 85}%)` },
      ],
      {
        duration: 580,
        easing: 'cubic-bezier(0.4, 0, 0.2, 1)',
      },
    );
  }, [frame, animate, quality]);

  return (
    <div className={styles.disk} aria-hidden="true">
      <img ref={initialRef} {...moonImage(initialFrame)} width="640" height="640" alt="" loading="lazy" />
      <div ref={layersRef} className={styles['disk-layers']} />
      <div ref={sweepRef} className={styles['disk-sweep']} />
    </div>
  );
}
