import * as THREE from 'three';
import { getQuality } from '../../app/quality';
import type { SceneOptions } from '../hostTypes';
import { runScene } from '../runScene';
import { createHeroRenderer, createHeroSetup, type HeroSharedState } from './heroAdapter';

export { onHeroSceneControls, type HeroSceneControls } from './heroBridge';

export function createHeroScene(options: SceneOptions) {
  const mobile = globalThis.matchMedia('(max-width: 820px), (pointer: coarse)').matches;
  const camBase = new THREE.Vector3(0, 0.55, 8);
  const lookAt = new THREE.Vector3(0, 0.45, 0);
  const moonPos = new THREE.Vector3(-7.4, 6.2, -34);
  const moonDir = moonPos.clone().sub(camBase).normalize();

  const shared: HeroSharedState = {
    mobile,
    camBase,
    lookAt,
    moonPos,
    moonDir,
    moonBaseY: moonPos.y,
    incenseBase: new THREE.Vector3(0, -0.98, 0),
    exitProgress: 0,
    uTime: { value: 0 },
    uIntro: { value: 0 },
    uExposure: { value: 1 },
    state: {
      progress: 0,
      form: 0,
      dissolve: 0,
      heat: 0,
      gyro: null,
    },
  };

  return runScene(options, {
    createRenderer: () => createHeroRenderer(getQuality()),
    setup: (renderer: THREE.WebGLRenderer) => createHeroSetup(options, shared, renderer),
  });
}
