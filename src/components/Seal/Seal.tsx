import { useId } from 'react';

export function Seal({ text = 'LUA ARCANA • INCENSOS E INCENSÁRIOS • ' }: { text?: string }) {
  const id = useId();
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <path id={id} d="M100 100m-78 0a78 78 0 1 1 156 0a78 78 0 1 1-156 0" />
      </defs>
      <text fontSize="12.4" letterSpacing="5.2" fill="currentColor">
        <textPath href={'#' + id}>
          {text}
          {text}
        </textPath>
      </text>
    </svg>
  );
}
