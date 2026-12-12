import { STAGE_CARD_COUNT } from './tarotData';

export interface CardSlotLayout {
  readonly ax: number;
  readonly ay: number;
  readonly z: number;
  readonly ry: number;
  readonly rz: number;
}

export interface DrawAnimationOptions {
  readonly chosenSlot: number;
  readonly previousSlot: number | null;
  readonly prepareFace: () => Promise<HTMLImageElement | null>;
  readonly onResult: () => void;
  readonly onComplete: () => void;
}

export interface StageNodes {
  readonly root: HTMLElement;
  readonly stage: HTMLElement;
  readonly titleWrap: HTMLElement;
  readonly reveal: HTMLElement;
  readonly cards: HTMLButtonElement[];
  readonly inners: HTMLElement[];
}

export function seededUnit(seed: number): number {
  const raw = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
  return raw - Math.floor(raw);
}

export function isMobileViewport(): boolean {
  return window.innerWidth <= 820;
}

export function buildStageLayout(count = STAGE_CARD_COUNT): readonly CardSlotLayout[] {
  const slots: CardSlotLayout[] = [];
  for (let i = 0; i < count; i += 1) {
    const front = i % 3 === 0;
    const angle = (i / count) * Math.PI * 2 + 0.4;
    let z = -260 - (i % 4) * 160;
    if (front) {
      z = 120 + (i % 2) * 120;
    }
    slots.push({
      ax: Math.cos(angle) * (0.36 + (i % 2) * 0.08),
      ay: Math.sin(angle),
      z,
      ry: -40 + seededUnit(i + 1) * 80,
      rz: -14 + seededUnit(i + 21) * 28,
    });
  }
  return slots;
}

export function cardHomeTransform(layout: readonly CardSlotLayout[], index: number) {
  const slot = layout[index];
  if (!slot) {
    return { x: 0, y: 0, z: 0, rotationX: 0, rotationZ: 0, opacity: 1, scale: 1 };
  }
  const mobile = isMobileViewport();
  let sx = 1;
  let band = 0.36;
  if (slot.ay > 0) {
    band = 0.31;
  }
  if (mobile) {
    sx = 0.9;
    band = 0.24;
  }
  // Match the scene perspective so rear cards cannot drift into the title.
  const depthCompensation = 1 - slot.z / 1400;
  const y = Math.sign(slot.ay) * (band + Math.abs(slot.ay) * 0.045);
  return {
    x: slot.ax * window.innerWidth * sx,
    y: y * window.innerHeight * depthCompensation,
    z: slot.z,
    rotationX: 0,
    rotationZ: slot.rz,
    opacity: 1,
    scale: 1,
  };
}

export function resolveRevealTarget(reduced: boolean) {
  const mobile = isMobileViewport();
  let x = -window.innerWidth * 0.17;
  let y = 0;
  let z = 320;
  let scale = 1.15;
  if (mobile) {
    x = 0;
    y = -window.innerHeight * 0.18;
    scale = 0.92;
  }
  if (reduced) {
    z = 0;
    scale = 1.45;
    if (mobile) {
      scale = 1.15;
    }
  }
  return { x, y, z, scale };
}

export interface WheelSlot {
  readonly angle: number;
  readonly radius: number;
  readonly depth: number;
}

export function buildWheel(layout: readonly CardSlotLayout[]): readonly WheelSlot[] {
  const order = layout
    .map((_, index) => index)
    .sort((a, b) => {
      return (layout[a]?.z ?? 0) - (layout[b]?.z ?? 0) || a - b;
    });
  let radiusRatio = 0.3;
  if (isMobileViewport()) {
    radiusRatio = 0.34;
  }
  const radius = Math.min(window.innerWidth, window.innerHeight) * radiusRatio;
  return layout.map((_, index) => ({
    angle: (index / layout.length) * Math.PI * 2,
    radius,
    depth: -440 + order.indexOf(index) * 48,
  }));
}

export function wheelPose(slot: WheelSlot, progress: number) {
  const angle = slot.angle + progress * Math.PI * 2.5;
  const depthScale = 1 - slot.depth / 1400;
  const radius = slot.radius * depthScale * (1 - Math.sin(progress * Math.PI) ** 2 * 0.16);
  return {
    x: Math.cos(angle) * radius,
    y: Math.sin(angle) * radius * 0.55,
    z: slot.depth,
    rotationZ: (angle * 180) / Math.PI + 90,
  };
}
