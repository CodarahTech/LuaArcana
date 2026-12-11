import type { Direction } from './sectionIntent';
import { anchorId } from './sectionRegistry';

export function bindObservers(root: HTMLElement, measure: () => void, sync: () => void) {
  let frame: number | undefined;
  function resize() {
    if (frame === undefined) {
      frame = requestAnimationFrame(() => {
        frame = undefined;
        measure();
      });
    }
  }
  const layout = new ResizeObserver(resize);
  layout.observe(root);
  for (const element of root.querySelectorAll(':scope > section, footer')) {
    layout.observe(element);
  }
  const header = document.querySelector('header');
  if (header) {
    layout.observe(header);
  }
  window.addEventListener('resize', resize);
  window.visualViewport?.addEventListener('resize', resize);
  window.addEventListener('scroll', sync, { passive: true });
  document.addEventListener('visibilitychange', sync);
  document.addEventListener('focusin', sync);
  return () => {
    if (frame !== undefined) {
      cancelAnimationFrame(frame);
    }
    layout.disconnect();
    window.removeEventListener('resize', resize);
    window.visualViewport?.removeEventListener('resize', resize);
    window.removeEventListener('scroll', sync);
    document.removeEventListener('visibilitychange', sync);
    document.removeEventListener('focusin', sync);
  };
}

export function bindAnchors(
  root: HTMLElement,
  navigate: (hash: string) => boolean,
  adapted: (id: string) => boolean,
) {
  function click(event: MouseEvent) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
      event.shiftKey || event.altKey || !(event.target instanceof Element)) {
      return;
    }
    const link = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!link || (link.closest('header') && !root.contains(link)) || link.target || link.hasAttribute('download')) {
      return;
    }
    const anchor = document.getElementById(anchorId(link.hash));
    const section = anchor?.closest('section[id]');
    if (anchor !== root && !(section && adapted(section.id))) {
      return;
    }
    if (navigate(link.hash)) {
      event.preventDefault();
      event.stopPropagation();
    }
  }
  document.addEventListener('click', click, true);
  return () => document.removeEventListener('click', click, true);
}

export function ignoredInput(target: EventTarget | null, direction: Direction, source: 'direct' | 'wheel' = 'direct') {
  if (document.querySelector('#loader, header[data-open="true"]')) {
    return true;
  }
  if (!(target instanceof Element)) {
    return false;
  }
  if ((target as HTMLElement).isContentEditable || target.closest(
    'input, textarea, select, [role="slider"], [role="listbox"], [data-section-scroll-native]',
  )) {
    return true;
  }
  if (source === 'direct' && target.closest('button, a[href], summary, [role="tab"]')) {
    return true;
  }
  for (let node: Element | null = target; node && node !== document.body; node = node.parentElement) {
    if (!/auto|scroll/.test(getComputedStyle(node).overflowY) || node.scrollHeight <= node.clientHeight) {
      continue;
    }
    if (direction < 0 && node.scrollTop > 1) {
      return true;
    }
    if (direction > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 1) {
      return true;
    }
  }
  return false;
}
