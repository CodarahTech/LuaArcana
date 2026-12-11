import gsap from 'gsap';
import type { Choreography, Transition } from '../../hooks/sectionRegistry';

export interface HeroExitPose {
  readonly progress: number;
  readonly drop: number;
  readonly contentOpacity: number;
}

export function createHeroExitTimeline(transition: Transition, render: (pose: HeroExitPose) => void): Choreography | undefined {
  const { fromId, toId } = transition;
  const forward = fromId === 'hero' && toId === 'manifesto';
  const reverse = fromId === 'manifesto' && toId === 'hero';
  if ((!forward && !reverse) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return undefined;
  }

  const pose = { drop: 0, contentOpacity: 1 };
  const timeline = gsap.timeline({
    paused: true,
    onUpdate: () => render({ progress: pose.drop, drop: pose.drop, contentOpacity: pose.contentOpacity }),
  });
  timeline
    .to(pose, { drop: 1, duration: 1, ease: 'power2.inOut' }, 0)
    .to(pose, { contentOpacity: 0, duration: 0.7, ease: 'power2.inOut' }, 0.2)
    // Keep the final pose in place during the last half-second of page travel.
    .to({}, { duration: 0.5 }, 1);

  return { timeline, scrollStart: 1 / 3 };
}
