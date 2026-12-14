import type { AnimatedTier } from './tiers';

export type SceneFrame = { elapsed: number; delta: number };
export type SceneOptions = {
  host: HTMLElement;
  tier: AnimatedTier;
  forced: boolean;
  signal: AbortSignal;
  onFallback: () => void;
};
export type FrameProfile = {
  label: string;
  dpr: number;
  fps?: number;
  still: boolean;
};

export type SceneHandle = { dispose: () => void; setVisible: (visible: boolean) => void };
export type SceneFactory = (options: SceneOptions) => SceneHandle | Promise<SceneHandle>;
export type LoadScene = () => Promise<SceneFactory>;
