import { useEffect, useState } from 'react';
import { createSectionStore } from './sectionScrollStore';

const store = createSectionStore(() => window.sessionStorage);
const controller = { store };

// Keep expensive media close to the viewport without controlling page movement.
export function useSectionAdapter(adapter: { id: string }) {
  const [nearby, setNearby] = useState(true);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const section = document.getElementById(adapter.id);
    if (!section || typeof IntersectionObserver === 'undefined') {return;}
    const view = new IntersectionObserver(([entry]) => setVisible(!!entry?.isIntersecting));
    const media = new IntersectionObserver(([entry]) => setNearby(!!entry?.isIntersecting), {
      rootMargin: '100% 0px',
    });
    view.observe(section);
    media.observe(section);
    return () => {
      view.disconnect();
      media.disconnect();
    };
  }, [adapter.id]);

  return { controller, mounted: nearby, visible };
}
