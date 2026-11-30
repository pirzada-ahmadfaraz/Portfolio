// Draws a small shaded torus in the site's purple palette into the browser-tab icon and spins it,
// echoing the ASCII torus on the home page. Browsers that ignore dynamic icons (Safari) keep the
// static favicon.svg / favicon.png from index.html.

const SIZE = 64;

// dark violet → violet → accent blue → lavender → near-white, indexed by surface brightness
const RAMP = [
  [46, 16, 101],
  [91, 33, 182],
  [124, 58, 237],
  [79, 70, 229],
  [168, 85, 247],
  [216, 180, 254],
  [245, 238, 255],
];

function shade(l) {
  const x = Math.max(0, Math.min(0.9999, l)) * (RAMP.length - 1);
  const i = Math.floor(x);
  const f = x - i;
  const a = RAMP[i], b = RAMP[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

export function drawTorus(ctx, size, A, B) {
  const img = ctx.createImageData(size, size);
  const zbuf = new Float32Array(size * size);
  const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
  const scale = size * 1.25;
  const step = 6.283 / (size * 6);
  for (let j = 0; j < 6.283; j += step) {
    const ct = Math.cos(j) * 0.8, st = Math.sin(j) * 0.8; // tube radius 0.8, ring radius 2
    const h = ct + 2;
    for (let i = 0; i < 6.283; i += step) {
      const sp = Math.sin(i), cp = Math.cos(i);
      const D = 1 / (sp * h * sA + st * cA + 8);
      const t = sp * h * cA - st * sA;
      const x = Math.floor(size / 2 + scale * D * (cp * h * cB - t * sB));
      const y = Math.floor(size / 2 + scale * D * (cp * h * sB + t * cB));
      if (x < 0 || x >= size || y < 0 || y >= size) continue;
      const o = x + size * y;
      if (D <= zbuf[o]) continue;
      zbuf[o] = D;
      const L = ((st * sA - sp * ct * cA) * cB - sp * ct * sA - st * cA - cp * ct * sB) / 0.8; // -√2..√2
      const [r, g, b] = shade((L + 1.1) / 2.5);
      img.data[o * 4] = r;
      img.data[o * 4 + 1] = g;
      img.data[o * 4 + 2] = b;
      img.data[o * 4 + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function startFavicon() {
  if (typeof document === "undefined") return;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SIZE;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  let link = document.querySelector('link[rel="icon"][data-live]');
  if (!link) {
    link = document.createElement("link");
    link.rel = "icon";
    link.type = "image/png";
    link.dataset.live = "";
    document.head.appendChild(link);
  }

  let A = 0.75, B = 0.35;
  const paint = () => {
    drawTorus(ctx, SIZE, A, B);
    link.href = canvas.toDataURL("image/png");
  };
  paint();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // ~12 fps is smooth at tab-icon size; background tabs get throttled by the browser anyway
  setInterval(() => {
    A += 0.09;
    B += 0.045;
    paint();
  }, 80);
}
