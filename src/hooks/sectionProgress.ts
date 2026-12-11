import type { SectionLocation } from './sectionHistory';
import type { Direction, Progress, ProgressSpec, SectionAdapter, SectionProgressEvent } from './sectionRegistry';
import { sectionScrollConfig as config } from './sectionScrollConfig';
import type { createSectionStore } from './sectionScrollStore';

export interface StepEntry {
  direction?: Direction;
  anchor?: Progress;
  restore?: SectionLocation;
  initial?: boolean;
  commitAnchor?: boolean;
}

function resolveEntry(ids: ProgressSpec['ids'], id: string, entry: StepEntry, saved: string | undefined) {
  if (entry.direction) {
    return { step: entry.direction < 0 && ids.at(-1) || ids[0], source: 'entry' as const, direction: entry.direction };
  }
  const historical = entry.restore?.sectionId === id && entry.restore.step;
  if (historical && ids.includes(historical)) {
    return { step: historical, source: 'restore' as const };
  }
  if (entry.anchor && ids.includes(entry.anchor.step)) {
    return { step: entry.anchor.step, source: 'anchor' as const };
  }
  if (!entry.initial && saved && ids.includes(saved)) {
    return { step: saved, source: 'restore' as const };
  }
  return { step: ids[0], source: 'entry' as const };
}

export function createSectionProgress(store: ReturnType<typeof createSectionStore>, reduced: () => boolean) {
  const current = new Map<string, string>();
  let lockedUntil = 0;

  function apply(
    adapter: SectionAdapter, step: string, phase: SectionProgressEvent['phase'],
    source: SectionProgressEvent['source'], direction: Direction | 0,
  ) {
    current.set(adapter.id, step);
    const reducedMotion = reduced();
    if (phase === 'commit') {
      store.saveStep(adapter.id, step);
      if (!reducedMotion) {
        lockedUntil = performance.now() + config.stepAnimationMs;
      }
    }
    adapter.onProgress?.({ progress: { kind: 'steps', step }, phase, source, direction, reducedMotion });
  }

  function adjacent(adapter: SectionAdapter, direction: Direction) {
    const ids = adapter.progress?.ids;
    const step = current.get(adapter.id);
    if (!ids || !step) {
      return undefined;
    }
    return ids[ids.indexOf(step) + direction];
  }

  function applyAnchor(adapter: SectionAdapter, step: string, entry: StepEntry) {
    if (entry.commitAnchor && current.get(adapter.id) !== step) {
      apply(adapter, step, 'commit', 'anchor', 0);
      return;
    }
    apply(adapter, step, 'prepare', 'anchor', 0);
    if (!entry.initial) {
      store.saveStep(adapter.id, step);
    }
  }

  return {
    current: (id: string) => current.get(id),
    locked: () => performance.now() < lockedUntil,
    unlock: () => { lockedUntil = 0; },
    prepare(adapter: SectionAdapter, entry?: StepEntry) {
      const ids = adapter.progress?.ids;
      if (!ids) {
        return;
      }
      if (!entry) {
        apply(adapter, current.get(adapter.id) ?? ids[0], 'prepare', 'entry', 0);
        return;
      }
      const next = resolveEntry(ids, adapter.id, entry, store.readStep(adapter.id));
      if (next.source === 'anchor') {
        applyAnchor(adapter, next.step, entry);
        return;
      }
      apply(adapter, next.step, 'prepare', next.source, next.direction ?? 0);
      if (next.source === 'restore') {
        store.saveStep(adapter.id, next.step);
      }
    },
    hasStep: (adapter: SectionAdapter, direction: Direction) => adjacent(adapter, direction) !== undefined,
    advance(adapter: SectionAdapter, direction: Direction) {
      const step = adjacent(adapter, direction);
      if (!step) {
        return false;
      }
      apply(adapter, step, 'commit', 'gesture', direction);
      return true;
    },
    set(adapter: SectionAdapter, progress: Progress) {
      const ids = adapter.progress?.ids;
      if (!ids?.includes(progress.step)) {
        return false;
      }
      if (current.get(adapter.id) !== progress.step) {
        apply(adapter, progress.step, 'commit', 'control', 0);
      }
      return true;
    },
  };
}
