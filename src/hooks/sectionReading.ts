import { sectionOffset, type SectionAdapter, type SectionBounds } from './sectionRegistry';

export function createSectionReading() {
  const last = new WeakMap<SectionAdapter, number>();

  function publish(section: SectionBounds, fraction: number) {
    const adapter = section.adapter;
    if (!adapter?.onReadingProgress || last.get(adapter) === fraction) {
      return;
    }
    last.set(adapter, fraction);
    adapter.onReadingProgress(fraction);
  }

  return {
    prepare: publish,
    sync(section: SectionBounds | undefined, top: number) {
      const adapter = section?.adapter;
      if (section && adapter && (section.end > section.start || !last.has(adapter))) {
        publish(section, sectionOffset(section, top));
      }
    },
  };
}
