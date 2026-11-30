import { useEffect, useRef } from "react";

const W = 34;
const H = 17;
const SHADE = ".,-~:;=!*#$@";

function render(A, B) {
  const out = new Array(W * H).fill(" ");
  const z = new Float32Array(W * H);
  const cA = Math.cos(A), sA = Math.sin(A), cB = Math.cos(B), sB = Math.sin(B);
  for (let j = 0; j < 6.283; j += 0.08) {
    const ct = Math.cos(j), st = Math.sin(j);
    const h = ct + 2;
    for (let i = 0; i < 6.283; i += 0.025) {
      const sp = Math.sin(i), cp = Math.cos(i);
      const D = 1 / (sp * h * sA + st * cA + 5);
      const t = sp * h * cA - st * sA;
      const x = Math.floor(W / 2 + 19 * D * (cp * h * cB - t * sB));
      const y = Math.floor(H / 2 + 9.5 * D * (cp * h * sB + t * cB));
      if (x < 0 || x >= W || y < 0 || y >= H) continue;
      const o = x + W * y;
      if (D > z[o]) {
        z[o] = D;
        const N = Math.floor(8 * ((st * sA - sp * ct * cA) * cB - sp * ct * sA - st * cA - cp * ct * sB));
        out[o] = SHADE[N > 0 ? N : 0];
      }
    }
  }
  let s = "";
  for (let r = 0; r < H; r++) s += out.slice(r * W, r * W + W).join("") + (r < H - 1 ? "\n" : "");
  return s;
}

export default function Torus() {
  const preRef = useRef(null);

  useEffect(() => {
    const pre = preRef.current;
    let A = 1.1, B = 0.4;
    let mA = 0, mB = 0;
    let speed = 1, target = 1;
    let drag = null;
    let raf = 0;

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    pre.textContent = render(A, B);
    if (reduce) return;

    function frame() {
      speed += (target - speed) * 0.06;
      if (!drag) {
        mA *= 0.94;
        mB *= 0.94;
        A += 0.014 * speed + mA;
        B += 0.007 * speed + mB;
      }
      pre.textContent = render(A, B);
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);

    const onEnter = () => { target = 2.6; };
    const onLeave = () => { target = 1; };
    const onDown = (e) => {
      drag = { x: e.clientX, y: e.clientY };
      pre.setPointerCapture(e.pointerId);
    };
    const onMove = (e) => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      const dy = e.clientY - drag.y;
      drag = { x: e.clientX, y: e.clientY };
      A += dy * 0.02;
      B += dx * 0.02;
      mA = dy * 0.02;
      mB = dx * 0.02;
    };
    const onUp = () => { drag = null; };

    pre.addEventListener("pointerenter", onEnter);
    pre.addEventListener("pointerleave", onLeave);
    pre.addEventListener("pointerdown", onDown);
    pre.addEventListener("pointermove", onMove);
    pre.addEventListener("pointerup", onUp);
    pre.addEventListener("pointercancel", onUp);
    return () => {
      cancelAnimationFrame(raf);
      pre.removeEventListener("pointerenter", onEnter);
      pre.removeEventListener("pointerleave", onLeave);
      pre.removeEventListener("pointerdown", onDown);
      pre.removeEventListener("pointermove", onMove);
      pre.removeEventListener("pointerup", onUp);
      pre.removeEventListener("pointercancel", onUp);
    };
  }, []);

  return (
    <figure className="torus">
      <pre ref={preRef} aria-hidden="true" />
      <figcaption>drag to spin</figcaption>
    </figure>
  );
}
