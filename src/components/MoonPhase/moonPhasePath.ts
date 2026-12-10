export function phasePath(cx: number, cy: number, radius: number, phase: number) {
  const progress = ((phase % 1) + 1) % 1;
  if (progress < 0.004 || progress > 0.996) {
    return '';
  }
  const cosine = Math.cos(2 * Math.PI * progress);
  const terminatorWidth = Math.max(0.001, Math.abs(cosine) * radius).toFixed(3);
  const top = cx + ' ' + (cy - radius);
  const bottom = cx + ' ' + (cy + radius);
  const waxing = progress <= 0.5;
  const limb = Number(waxing);
  const litRight = cosine > 0;
  const terminator = Number(waxing !== litRight);
  return [
    'M',
    top,
    'A',
    radius,
    radius,
    0,
    0,
    limb,
    bottom,
    'A',
    terminatorWidth,
    radius,
    0,
    0,
    terminator,
    top,
    'Z',
  ].join(' ');
}
