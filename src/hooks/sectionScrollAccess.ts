import type { SectionAdapter } from './sectionRegistry';
import type { createSectionScroll } from './sectionScroll';

type SectionScroll = ReturnType<typeof createSectionScroll>;
let current: SectionScroll | undefined;
const adapters = new Set<SectionAdapter>();
const unregister = new Map<SectionAdapter, () => void>();
const listeners = new Set<() => void>();

export function publishSectionScroll(instance?: SectionScroll) {
  unregister.clear();
  current = instance;
  if (instance) {
    for (const adapter of adapters) {
      unregister.set(adapter, instance.register(adapter));
    }
  }
  for (const listener of listeners) {
    listener();
  }
}

export function getSectionScroll() {
  return current;
}

export function subscribeSectionScroll(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function registerSectionAdapter(adapter: SectionAdapter) {
  adapters.add(adapter);
  if (current) {
    unregister.set(adapter, current.register(adapter));
  }
  return () => {
    unregister.get(adapter)?.();
    unregister.delete(adapter);
    adapters.delete(adapter);
  };
}
