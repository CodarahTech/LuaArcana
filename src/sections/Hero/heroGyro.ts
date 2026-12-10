import type { HeroSceneControls } from '../../three/hero/createHeroScene';

export function createGyroAttacher(getControls: () => HeroSceneControls | null) {
  let activeHandler: ((ev: DeviceOrientationEvent) => void) | null = null;
  let generation = 0;
  let pending = false;

  const attach = () => {
    if (activeHandler || pending) {
      return;
    }
    const handler = (ev: DeviceOrientationEvent) => {
      if (ev.gamma === null || ev.beta === null) {
        return;
      }
      const ctrl = getControls();
      if (!ctrl) {
        return;
      }
      const gx = Math.max(-1, Math.min(1, ev.gamma / 25));
      const gy = Math.max(-1, Math.min(1, (ev.beta - 45) / 25));
      ctrl.setGyro(gx, gy);
    };
    const devOrient = window.DeviceOrientationEvent as
      (typeof DeviceOrientationEvent & { requestPermission?: () => Promise<string> }) | undefined;
    if (!devOrient) {
      return;
    }
    if (typeof devOrient.requestPermission === 'function') {
      const token = ++generation;
      pending = true;
      void devOrient
        .requestPermission()
        .then((status) => {
          if (token !== generation) {
            return;
          }
          pending = false;
          if (status === 'granted') {
            activeHandler = handler;
            window.addEventListener('deviceorientation', handler);
          }
        })
        .catch(() => {
          if (token === generation) {
            pending = false;
          }
        });
      return;
    }
    activeHandler = handler;
    window.addEventListener('deviceorientation', handler);
  };
  const detach = () => {
    generation += 1;
    pending = false;
    if (activeHandler) {
      window.removeEventListener('deviceorientation', activeHandler);
      activeHandler = null;
    }
  };
  return { attach, detach };
}
