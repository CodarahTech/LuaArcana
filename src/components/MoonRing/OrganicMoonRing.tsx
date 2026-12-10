import { useId } from 'react';
import { ringDots, ringSpikes, ringStrokes } from './moonRingGeometry';

export function OrganicMoonRing({ activeMoon }: { readonly activeMoon: number }) {
  const gradient = useId();
  const color = 'url(#' + gradient + ')';

  return (
    <svg viewBox="0 0 200 200" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#287097" />
          <stop offset="0.55" stopColor="#7E99B7" />
          <stop offset="1" stopColor="#ECEEF2" />
        </linearGradient>
      </defs>
      {ringStrokes.map(({ path, width, moon }, index) => (
        <path
          key={index}
          data-lit={moon === activeMoon}
          d={path}
          stroke={color}
          strokeWidth={width * 1.1}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      ))}
      {ringSpikes.map((path) => (
        <path key={path} d={path} fill={color} />
      ))}
      {ringDots.map(({ x, y, r }, index) => (
        <circle key={index} cx={x} cy={y} r={r} fill={color} />
      ))}
    </svg>
  );
}
