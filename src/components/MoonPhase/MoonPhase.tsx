import { phasePath } from './moonPhasePath';

export function MoonPhase({ phase }: { phase: number }) {
  return (
    <svg viewBox="0 0 100 100" aria-hidden="true">
      <circle cx="50" cy="50" r="46" fill="none" stroke="currentColor" />
      <path d={phasePath(50, 50, 46, phase)} fill="currentColor" />
    </svg>
  );
}
