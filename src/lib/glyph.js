// Name is rasterised once into a grid of cells (in em units) so the intro and
// the header draw the exact same pixels at different sizes.
export const CELLS = 14;
export const FONT = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
const REF = 210;

export function sampleText(text) {
  const step = REF / CELLS;
  const c = document.createElement("canvas");
  const ctx = c.getContext("2d", { willReadFrequently: true });
  ctx.font = `700 ${REF}px ${FONT}`;
  const w = Math.ceil(ctx.measureText(text).width + step * 2);
  const h = Math.ceil(REF * 1.4);
  c.width = w;
  c.height = h;
  ctx.font = `700 ${REF}px ${FONT}`;
  ctx.textBaseline = "middle";
  ctx.fillText(text, step, h / 2);
  const data = ctx.getImageData(0, 0, w, h).data;

  const raw = [];
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (let y = step / 2; y < h; y += step) {
    for (let x = step / 2; x < w; x += step) {
      if (data[(Math.floor(y) * w + Math.floor(x)) * 4 + 3] > 120) {
        raw.push([x, y]);
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  const cell = 1 / CELLS;
  return {
    pts: raw.map(([x, y]) => ({ x: (x - minX) / REF, y: (y - minY) / REF })),
    w: (maxX - minX) / REF + cell,
    h: (maxY - minY) / REF + cell,
  };
}

export const INK = [16, 18, 25];
export const ACCENT = [36, 64, 255];

export function mix(t) {
  const r = Math.round(INK[0] + (ACCENT[0] - INK[0]) * t);
  const g = Math.round(INK[1] + (ACCENT[1] - INK[1]) * t);
  const b = Math.round(INK[2] + (ACCENT[2] - INK[2]) * t);
  return `rgb(${r},${g},${b})`;
}
