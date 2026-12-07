export const norm = (s) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
export const decade = (c) => String(Math.floor(c.year / 10) * 10) + 's';
export const name = (c) => c.year + ' ' + c.make + ' ' + c.model;
export function matches(c, { q = '', province = '', town = '', era = '' }) {
  const text = norm(
    [name(c), c.town, c.province, c.note, c.design, c.basis, c.source].join(
      ' ',
    ),
  );
  return (
    (!province || c.province === province) &&
    (!town || c.town === town) &&
    (!era || decade(c) === era) &&
    norm(q)
      .split(' ')
      .every((w) => text.includes(w))
  );
}
export function rotation(rpm, fps, n) {
  // Integer remainder keeps the half-spacing tie exact.
  const denom = 60 * fps,
    raw = rpm * n,
    rest = raw % denom,
    tie = 2 * rest === denom,
    skip = Math.round(raw / denom);
  const apparent = ((raw - skip * denom) * 360) / (denom * n);
  return {
    angle: (rpm * 6) / fps,
    pitch: 360 / n,
    apparent,
    tie,
    skip,
    speed: (apparent * fps) / 6,
    limit: (fps * 30) / n,
  };
}
