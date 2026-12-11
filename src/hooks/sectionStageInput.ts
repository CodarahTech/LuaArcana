import type { SectionInputActions } from './sectionInput';
import { stageDirection, type Point } from './sectionIntent';
import { ignoredInput } from './sectionScrollDom';

export function dragStage(target: EventTarget | null) {
  if (target instanceof Element) {
    const stage = target.closest('[data-section-drag]');
    if (stage?.closest('[data-section-registered]')) {
      return stage;
    }
  }
  return null;
}

export function releaseStage(actions: SectionInputActions, start: Point, end: Point, target: EventTarget | null) {
  const direction = stageDirection(start, end);
  if (!direction || actions.locked() || ignoredInput(target, direction)) {
    return false;
  }
  if (actions.boundary(direction) === 'claim') {
    return actions.advance(direction);
  }
  return actions.readStage(direction, Math.abs(start.y - end.y));
}

export function bindStageMouse(actions: SectionInputActions) {
  let press: { start: Point; id: number; target: EventTarget | null } | undefined;

  function down(event: PointerEvent) {
    const stage = dragStage(event.target);
    if (event.pointerType === 'mouse' && event.button === 0 && !actions.locked() && stage && actions.stageActive(stage)) {
      press = { start: { x: event.clientX, y: event.clientY, time: event.timeStamp }, id: event.pointerId, target: event.target };
    }
  }

  function up(event: PointerEvent) {
    const current = press;
    press = undefined;
    if (current?.id === event.pointerId && !window.getSelection()?.toString()) {
      const end = { x: event.clientX, y: event.clientY, time: event.timeStamp };
      releaseStage(actions, current.start, end, current.target);
    }
  }

  function reset() { press = undefined; }
  window.addEventListener('pointerdown', down, true);
  window.addEventListener('pointerup', up, true);
  window.addEventListener('pointercancel', reset, true);
  return {
    reset,
    dispose() {
      window.removeEventListener('pointerdown', down, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', reset, true);
    },
  };
}
