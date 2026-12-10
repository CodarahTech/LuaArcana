import { useId } from 'react';
import { getRingGeometry, pointsToPath } from './moonRingGeometry';

interface OrganicMoonRingProps {
  readonly gradient?: boolean;
  readonly strokeScale?: number;
  readonly className?: string;
  readonly activeMoon?: number;
  readonly litStrokeClassName?: string;
}

export function OrganicMoonRing({
  gradient = false,
  strokeScale = 1,
  className,
  activeMoon,
  litStrokeClassName,
}: OrganicMoonRingProps) {
  const gradId = useId();
  const geometry = getRingGeometry();
  let strokeColor = 'currentColor';
  if (gradient) {
    strokeColor = `url(#${gradId})`;
  }

  return (
    <svg className={className} viewBox="0 0 200 200" fill="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="1" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#287097" />
          <stop offset="0.55" stopColor="#7E99B7" />
          <stop offset="1" stopColor="#ECEEF2" />
        </linearGradient>
      </defs>
      {geometry.strokes.map((stroke, index) => {
        const isLit = typeof activeMoon === 'number' && stroke.moon === activeMoon;
        let strokeClass = 'ring-stroke';
        if (isLit && litStrokeClassName) {
          strokeClass = `ring-stroke ${litStrokeClassName}`;
        }
        return (
          <path
            key={index}
            className={strokeClass}
            data-ring-stroke={index}
            data-moon-stroke={stroke.moon}
            d={pointsToPath(stroke.pts)}
            pathLength={1}
            fill="none"
            stroke={strokeColor}
            strokeWidth={(stroke.w * strokeScale).toFixed(2)}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      })}
      {geometry.spikes.map((spike, index) => (
        <path
          key={index}
          className="ring-spike"
          d={`${pointsToPath(spike.pts)}Z`}
          fill={strokeColor}
        />
      ))}
      {geometry.dots.map((dot, index) => (
        <circle
          key={index}
          className="ring-dot"
          cx={dot.x}
          cy={dot.y}
          r={dot.r}
          fill={strokeColor}
        />
      ))}
    </svg>
  );
}
