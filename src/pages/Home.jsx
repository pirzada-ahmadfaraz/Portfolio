import { useEffect, useRef, useState } from "react";
import { NAME, EMAIL, TAGLINE, socials, sections } from "../data/content";
import { writeups } from "../lib/writeups";
import { sampleText } from "../lib/glyph";
import { Link } from "../lib/router";
import DotName from "../components/DotName";
import Intro from "../components/Intro";
import Torus from "../components/Torus";
import Clock from "../components/Clock";

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const NAME_SIZE = window.innerWidth < 640 ? 24 : 28;
export const BASE_TITLE = document.title;

// The intro plays once per page load; coming back from /writeups skips it.
let introPlayed = false;
let glyphCache = null;

const icons = {
  x: (
    <path d="M18.9 1.15h3.68l-8.04 9.19L24 22.85h-7.4l-5.8-7.58-6.64 7.58H.47l8.6-9.83L0 1.15h7.6l5.24 6.93 6.06-6.93Zm-1.3 19.5h2.04L6.49 3.24H4.3l13.3 17.4Z" />
  ),
  linkedin: (
    <path d="M20.5 2h-17A1.5 1.5 0 0 0 2 3.5v17A1.5 1.5 0 0 0 3.5 22h17a1.5 1.5 0 0 0 1.5-1.5v-17A1.5 1.5 0 0 0 20.5 2ZM8 19H5v-9h3v9ZM6.5 8.25a1.75 1.75 0 1 1 1.8-1.75 1.78 1.78 0 0 1-1.8 1.75ZM19 19h-3v-4.74c0-1.42-.6-1.93-1.38-1.93A1.74 1.74 0 0 0 13 14.19V19h-3v-9h2.9v1.3a3.11 3.11 0 0 1 2.7-1.4c1.55 0 3.4.86 3.4 3.66V19Z" />
  ),
  github: (
    <path d="M12 0a12 12 0 0 0-3.8 23.39c.6.11.8-.26.8-.58v-2.23c-3.34.73-4.03-1.42-4.03-1.42-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.24 1.84 1.24 1.07 1.83 2.8 1.3 3.49 1 .1-.78.42-1.31.76-1.6-2.67-.31-5.47-1.34-5.47-5.93 0-1.31.47-2.38 1.24-3.22-.13-.3-.54-1.52.11-3.18 0 0 1.01-.32 3.3 1.23a11.5 11.5 0 0 1 6.01 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.66.24 2.88.12 3.18.77.84 1.23 1.91 1.23 3.22 0 4.61-2.8 5.62-5.48 5.92.43.37.82 1.1.82 2.22v3.29c0 .32.19.7.8.58A12 12 0 0 0 12 0Z" />
  ),
  mail: (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 6-10 7L2 6" />
    </g>
  ),
};

function Row({ row, i }) {
  const inner = (
    <>
      <span className="row-name">{row.name}</span>
      <span className="row-desc">{row.desc}</span>
      <span className="row-meta">
        {row.meta}
        {(row.href || row.to) && <span className="arrow" aria-hidden="true">↗</span>}
      </span>
    </>
  );
  const style = { "--i": i };
  if (row.to) {
    return <Link to={row.to} className="row reveal" style={style}>{inner}</Link>;
  }
  if (row.href) {
    return (
      <a className="row reveal" href={row.href} target="_blank" rel="noopener noreferrer" style={style}>
        {inner}
      </a>
    );
  }
  return <div className="row reveal" style={style}>{inner}</div>;
}

const writeupRow = {
  name: "write-ups",
  desc: "how each bug was found and fixed",
  meta: `${writeups.length} ${writeups.length === 1 ? "post" : "posts"}`,
  to: "/writeups",
};
const allSections = sections
  .map((sec) => (sec.label === "security" && writeups.length ? { ...sec, rows: [...sec.rows, writeupRow] } : sec))
  .filter((sec) => sec.rows.length);

export default function Home() {
  const skipIntro = reduceMotion || introPlayed;
  const [glyph, setGlyph] = useState(glyphCache);
  const [ready, setReady] = useState(skipIntro);
  const [introDone, setIntroDone] = useState(skipIntro);
  const [toast, setToast] = useState(false);
  const anchorRef = useRef(null);
  const toastTimer = useRef(0);

  useEffect(() => {
    document.title = BASE_TITLE;
    document.documentElement.classList.add("locked");
    return () => document.documentElement.classList.remove("locked");
  }, []);

  useEffect(() => {
    if (glyphCache) return;
    let alive = true;
    const fontReady = Promise.race([
      document.fonts.load('700 210px "IBM Plex Mono"'),
      new Promise((r) => setTimeout(r, 1500)),
    ]);
    fontReady.then(() => {
      glyphCache = sampleText(NAME);
      if (alive) setGlyph(glyphCache);
    });
    return () => {
      alive = false;
    };
  }, []);

  async function copyEmail(e) {
    e.preventDefault();
    try {
      await navigator.clipboard.writeText(EMAIL);
      setToast(true);
      clearTimeout(toastTimer.current);
      toastTimer.current = setTimeout(() => setToast(false), 1800);
    } catch {
      window.location.href = `mailto:${EMAIL}`;
    }
  }

  let n = 3;

  return (
    <div className={`page page--home${ready ? " is-ready" : ""}`}>
      <header className="top">
        <div className="id">
          <h1 className="name">
            <span className="sr-only">Pirzada Ahmad Faraz</span>
            <DotName text={NAME} glyph={glyph} size={NAME_SIZE} hidden={!introDone} anchorRef={anchorRef} />
          </h1>
          <p className="tagline reveal" style={{ "--i": 0 }}>{TAGLINE}</p>
          <nav className="socials reveal" style={{ "--i": 1 }} aria-label="Social links">
            {socials.map((s) => (
              <a
                key={s.id}
                href={s.href}
                className="social"
                aria-label={s.label}
                title={s.id === "mail" ? "copy email" : undefined}
                {...(s.id === "mail"
                  ? { onClick: copyEmail }
                  : { target: "_blank", rel: "noopener noreferrer" })}
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                  {icons[s.id]}
                </svg>
              </a>
            ))}
          </nav>
        </div>
        <div className="torus-slot reveal" style={{ "--i": 2 }}>
          <Torus />
        </div>
      </header>

      <main className="sections">
        {allSections.map((sec) => (
          <section key={sec.label} className="section">
            <h2 className="label reveal" style={{ "--i": n++ }}>
              <span className="tilde">~/</span>
              {sec.label}
            </h2>
            {sec.rows.map((row) => (
              <Row key={row.name} row={row} i={n++} />
            ))}
          </section>
        ))}
      </main>

      <footer className="foot reveal" style={{ "--i": n }}>
        <Clock />
        <a href={`mailto:${EMAIL}`} className="foot-mail">{EMAIL}</a>
      </footer>

      {!introDone && (
        <Intro
          glyph={glyph}
          targetRef={anchorRef}
          targetSize={NAME_SIZE}
          onDock={() => setReady(true)}
          onDone={() => {
            introPlayed = true;
            setIntroDone(true);
          }}
        />
      )}

      <div className={`toast${toast ? " on" : ""}`} role="status" aria-live="polite">
        {toast ? `copied ${EMAIL}` : ""}
      </div>
    </div>
  );
}
