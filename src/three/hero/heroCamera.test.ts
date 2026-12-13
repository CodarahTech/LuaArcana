import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { applyMoonExitProgress, resolveMobileViewportPose } from './heroCamera';
import { HERO_WATER_Y } from './water';

describe('hero mobile viewport pose & exit progress', () => {
  it('crosses the 600 px mobile threshold cleanly and keeps desktop untouched', () => {
    const portrait = resolveMobileViewportPose(390, 844);
    expect(portrait).toMatchObject({
      fov: 42,
      moonX: -2.6,
      moonY: 7.6,
      incenseY: -0.98,
      incenseZ: -2.55,
    });
    expect(portrait.incenseX).toBeCloseTo(1.29);
    expect(portrait.incenseY - 0.035).toBeGreaterThan(HERO_WATER_Y);
    expect(resolveMobileViewportPose(600, 844)).toEqual({
      fov: 42,
      moonX: -2.6,
      moonY: 7.6,
      incenseX: 1.32,
      incenseY: -0.98,
      incenseZ: -2.55,
    });
    expect(resolveMobileViewportPose(601, 844)).toEqual({
      fov: 42,
      moonX: -3.4,
      moonY: 6.2,
      incenseX: 0,
      incenseY: -0.98,
      incenseZ: 0,
    });
    expect(resolveMobileViewportPose(1440, 900)).toEqual({
      fov: 35,
      moonX: -7.4,
      moonY: 6.2,
      incenseX: 0,
      incenseY: -0.98,
      incenseZ: 0,
    });
  });

  it('reapplies zero and mid exit progress from the current viewport base height', () => {
    const mobile = resolveMobileViewportPose(390, 844);
    const shared = {
      camBase: new THREE.Vector3(0, 0.55, 8),
      moonPos: new THREE.Vector3(mobile.moonX, mobile.moonY, -34),
      moonDir: new THREE.Vector3(),
      moonBaseY: mobile.moonY,
      exitProgress: 0,
      uExposure: { value: 1 },
    };
    const moonMesh = new THREE.Object3D();

    applyMoonExitProgress(shared, moonMesh, 0);
    expect(shared.moonPos.y).toBeCloseTo(7.6);
    expect(moonMesh.position.y).toBeCloseTo(7.6);

    applyMoonExitProgress(shared, moonMesh, 0.5);
    const expectedMid390 = 7.6 + (HERO_WATER_Y - 4.1 - 7.6) * 0.5;
    expect(shared.moonPos.y).toBeCloseTo(expectedMid390);
    expect(shared.uExposure.value).toBeCloseTo(0.5);

    const tablet = resolveMobileViewportPose(601, 844);
    shared.moonPos.x = tablet.moonX;
    shared.moonBaseY = tablet.moonY;
    applyMoonExitProgress(shared, moonMesh);
    const expectedMid601 = 6.2 + (HERO_WATER_Y - 4.1 - 6.2) * 0.5;
    expect(shared.moonPos.y).toBeCloseTo(expectedMid601);
    expect(moonMesh.position.y).toBeCloseTo(expectedMid601);
  });
});
