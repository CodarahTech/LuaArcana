import { useId } from 'react';

const STICK_ANGLES = [-22, -11, 0, 11, 22] as const;

export function IncenseArt({ color }: { readonly color: string }) {
  const gradId = useId();

  return (
    <svg viewBox="0 0 300 400" aria-hidden="true">
      <defs>
        <linearGradient id={gradId} x1="0" x2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.45" />
          <stop offset="0.45" stopColor={color} />
          <stop offset="1" stopColor={color} stopOpacity="0.35" />
        </linearGradient>
      </defs>
      {STICK_ANGLES.map((angle, index) => {
        const len = 300 - Math.abs(angle) * 1.6;
        let tipColor = color;
        if (index === 2) {
          tipColor = '#E8A25C';
        }
        return (
          <g key={angle} transform={`rotate(${angle * 0.45} 150 360)`}>
            <rect
              x="147"
              y={360 - len}
              width="6"
              height={len - 70}
              rx="3"
              fill={`url(#${gradId})`}
            />
            <rect x="148.5" y={360 - 72} width="3" height="74" fill="#C9A170" />
            <circle cx="150" cy={360 - len} r="3.2" fill={tipColor} />
          </g>
        );
      })}
      <rect x="118" y="250" width="64" height="34" rx="2" fill="#ECEEF2" />
      <rect
        x="118"
        y="250"
        width="64"
        height="34"
        rx="2"
        fill="none"
        stroke={color}
        strokeWidth="0.8"
      />
      <text
        x="150"
        y="271"
        textAnchor="middle"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontSize="7"
        letterSpacing="2"
        fill="#231F20"
      >
        LUA ARCANA
      </text>
    </svg>
  );
}
