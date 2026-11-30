import { useEffect, useRef } from "react";
import { CELLS, mix } from "../lib/glyph";

const ASSEMBLE = 620;
const DOCK_AT = 1650;
const DOCK = 820;

const easeOutExpo = (t) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * t));
const easeInOutQuart = (t) =>
  t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
const lerp = (a, b, t) => a + (b - a) * t;

export default function Intro({ glyph, targetRef, targetSize, onDock, onDone }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const cbs = useRef({ onDock, onDone });
  cbs.current = { onDock, onDone };

  useEffect(() => {
    if (!glyph) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    canvas.width = vw * dpr;
    canvas.height = vh * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const big = Math.min((vw * 0.84) / glyph.w, (vh * 0.34) / glyph.h, 150);
    const cx = (vw - glyph.w * big) / 2;
    const cy = (vh - glyph.h * big) / 2;

    const px = glyph.pts.map((p) => ({
      x: p.x,
      y: p.y,
      from: (Math.random() - 0.5) * vw * 1.1,
      delay: (p.x / glyph.w) * 520 + Math.random() * 300,
    }));

    let start = null;
    let raf = 0;
    let target = null;
    let docked = false;
    let skip = false;

    function frame(now) {
      if (start === null) start = now;
      if (skip) {
        start = Math.min(start, now - DOCK_AT);
        skip = false;
      }
      const t = now - start;
      let k = 0;
      if (t >= DOCK_AT) {
        if (!docked) {
          docked = true;
          target = targetRef.current?.getBoundingClientRect() ?? { left: cx, top: cy };
          cbs.current.onDock();
        }
        k = Math.min((t - DOCK_AT) / DOCK, 1);
      }
      const e = easeInOutQuart(k);
      const fs = docked ? lerp(big, targetSize, e) : big;
      const ox = docked ? lerp(cx, target.left, e) : cx;
      const oy = docked ? lerp(cy, target.top, e) : cy;
      const s = (fs / CELLS) * 0.84;

      ctx.clearRect(0, 0, vw, vh);
      ctx.fillStyle = `rgba(255,255,255,${1 - Math.min(k * 1.6, 1)})`;
      ctx.fillRect(0, 0, vw, vh);

      for (const p of px) {
        const q = Math.max(0, Math.min((t - p.delay) / ASSEMBLE, 1));
        if (q === 0) continue;
        const eq = easeOutExpo(q);
        ctx.fillStyle = mix(q < 1 ? 1 - eq * 0.6 : 0);
        ctx.fillRect(ox + p.x * fs + p.from * (1 - eq), oy + p.y * fs, s, s);
      }

      if (k >= 1) {
        cbs.current.onDone();
        return;
      }
      raf = requestAnimationFrame(frame);
    }

    wrapRef.current.style.background = "transparent";
    raf = requestAnimationFrame(frame);

    const onSkip = () => {
      skip = true;
    };
    window.addEventListener("keydown", onSkip);
    const wrap = wrapRef.current;
    wrap.addEventListener("click", onSkip);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", onSkip);
      wrap.removeEventListener("click", onSkip);
    };
  }, [glyph, targetRef, targetSize]);

  return (
    <div ref={wrapRef} className="intro" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
