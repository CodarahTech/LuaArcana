const moonAngles = [-44, -62, -80, -101, -125, -151, 180, 152, 124, 100, 77, 60, 41];

export function MoonRing() {
  return (
    <svg viewBox="0 0 200 200" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="100" cy="100" r="88" />
      <circle cx="100" cy="100" r="54" />
      <path d="M6 100H194" />
      {[12, 46, 100, 154, 188].map((x) => (
        <circle key={x} cx={x} cy="100" r="2" fill="currentColor" />
      ))}
      {moonAngles.map((angle) => {
        const radians = (angle * Math.PI) / 180;
        return (
          <circle
            key={angle}
            cx={100 + 71 * Math.cos(radians)}
            cy={100 + 71 * Math.sin(radians)}
            r="5"
          />
        );
      })}
    </svg>
  );
}
