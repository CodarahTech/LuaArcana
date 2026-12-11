export const SECTION_SCROLL_ENABLED = false;

export const sectionScrollConfig = {
  edgePx: 8,
  wheelPx: 96,
  wheelWindowMs: 180,
  linePx: 16,
  trackpadPx: 110,
  trackpadWindowMs: 160,
  trackpadSamples: 2,
  trackpadSamplePx: 50,
  quietMs: 100,
  cooldownMs: 220,
  touchPx: 56,
  touchPxPerMs: 0.28,
  touchVelocityMs: 80,
  verticalRatio: 1.4,
  reboundPx: 12,
  reboundMs: 140,
  reboundEase: 'power2.out',
  transitionMs: 520,
  transitionEase: 'power2.inOut',
  headerGapPx: 16,
} as const;
