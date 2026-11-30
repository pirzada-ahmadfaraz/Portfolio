import { useEffect, useRef } from "react";
import { CELLS, mix } from "../lib/glyph";

const PAD = 28;
const RADIUS = 22;

export default function DotName({ glyph, size, hidden, anchorRef, text }) {
  const canvasRef = useRef(null);

  useEffect(() => {
    if (!glyph) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const W = glyph.w * size + PAD * 2;
    const H = glyph.h * size + PAD * 2;
    canvas.width = Math.ceil(W * dpr);
    canvas.height = Math.ceil(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const s = (size / CELLS) * 0.84;
    const px = glyph.pts.map((p) => ({
      hx: PAD + p.x * size,
      hy: PAD + p.y * size,
      dx: 0, dy: 0, vx: 0, vy: 0,
    }));
    let mouse = null;
    let raf = 0;
    let running = false;

    function frame() {
      ctx.clearRect(0, 0, W, H);
      let energy = 0;
      for (const p of px) {
        if (mouse) {
          const ex = p.hx + p.dx - mouse.x;
          const ey = p.hy + p.dy - mouse.y;
          const d2 = ex * ex + ey * ey;
          if (d2 < RADIUS * RADIUS) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / RADIUS) * 1.5;
            p.vx += (ex / d) * f;
            p.vy += (ey / d) * f;
          }
        }
        p.vx = (p.vx - p.dx * 0.13) * 0.8;
        p.vy = (p.vy - p.dy * 0.13) * 0.8;
        p.dx += p.vx;
        p.dy += p.vy;
        const off = Math.abs(p.dx) + Math.abs(p.dy);
        energy += off + Math.abs(p.vx) + Math.abs(p.vy);
        ctx.fillStyle = mix(Math.min(off / 5, 1));
        ctx.fillRect(p.hx + p.dx, p.hy + p.dy, s, s);
      }
      if (mouse || energy > 0.3) {
        raf = requestAnimationFrame(frame);
      } else {
        running = false;
      }
    }
    const kick = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(frame);
      }
    };

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const local = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const onMove = (e) => {
      if (reduce || e.pointerType === "touch") return;
      mouse = local(e);
      kick();
    };
    const onLeave = () => {
      mouse = null;
    };
    const onClick = () => {
      if (reduce) return;
      for (const p of px) {
        p.vx += (Math.random() - 0.5) * 16;
        p.vy += (Math.random() - 0.5) * 10;
      }
      kick();
    };

    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerleave", onLeave);
    canvas.addEventListener("click", onClick);
    running = true;
    frame();

    return () => {
      cancelAnimationFrame(raf);
      canvas.removeEventListener("pointermove", onMove);
      canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("click", onClick);
    };
  }, [glyph, size]);

  if (!glyph) {
    return (
      <span ref={anchorRef} className="name-fallback" style={{ fontSize: size }} aria-hidden="true">
        {text}
      </span>
    );
  }

  const boxW = glyph.w * size;
  const boxH = glyph.h * size;

  return (
    <span
      ref={anchorRef}
      className="name-box"
      style={{ width: boxW, height: boxH, visibility: hidden ? "hidden" : "visible" }}
    >
      <canvas ref={canvasRef} aria-hidden="true" style={{ margin: -PAD }} />
    </span>
  );
}
