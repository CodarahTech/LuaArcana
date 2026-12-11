import { useEffect, useRef, useState } from 'react';
import { bindMoonFrames, moonImage } from './moonFrames';
import styles from './Rituais.module.scss';

export function PhaseMoonDisk({ frame, animate }: { readonly frame: number; readonly animate: boolean }) {
  const [initialFrame] = useState(frame);
  const layersRef = useRef<HTMLDivElement>(null);
  const initialRef = useRef<HTMLImageElement>(null);
  const controllerRef = useRef<ReturnType<typeof bindMoonFrames> | null>(null);

  useEffect(() => {
    if (!layersRef.current || typeof initialRef.current?.decode !== 'function') {
      return;
    }

    const controller = bindMoonFrames(layersRef.current, initialRef.current, initialFrame);
    controllerRef.current = controller;
    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [initialFrame]);

  useEffect(() => {
    controllerRef.current?.show(frame, animate);
  }, [frame, animate]);

  return (
    <div className={styles.disk} aria-hidden="true">
      <img ref={initialRef} {...moonImage(initialFrame)} width="640" height="640" alt="" loading="lazy" />
      <div ref={layersRef} className={styles['disk-layers']} />
    </div>
  );
}
