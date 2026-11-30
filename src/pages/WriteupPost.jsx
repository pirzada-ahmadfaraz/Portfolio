import { useEffect } from "react";
import { Link } from "../lib/router";
import { writeups, formatDate } from "../lib/writeups";
import Severity from "../components/Severity";

const STATUS = { patched: "fixed", disclosed: "disclosed", submitted: "reported" };
import { BASE_TITLE } from "./Home";

export default function WriteupPost({ slug }) {
  const w = writeups.find((x) => x.slug === slug);

  useEffect(() => {
    const who = BASE_TITLE.split(" — ")[0];
    document.title = w ? `${w.title} · ${who}` : `not found · ${who}`;
  }, [w]);

  if (!w) {
    return (
      <div className="page page--doc">
        <Link to="/writeups" className="back">
          <span className="back-arrow">&lt;-</span> writeups
        </Link>
        <p className="empty">That write-up doesn't exist. It may have been renamed.</p>
      </div>
    );
  }

  return (
    <article className="page page--doc">
      <Link to="/writeups" className="back">
        <span className="back-arrow">&lt;-</span> writeups
      </Link>

      {w.draft && (
        <p className="draft-note">draft · visible on localhost only, left out of the live site</p>
      )}

      <header className="post-head">
        <h1 className="post-title">{w.title}</h1>
        {w.summary && <p className="post-summary">{w.summary}</p>}
        <dl className="facts">
          {w.target && <Fact label="target">{w.target}</Fact>}
          {w.class && <Fact label="class">{w.class}</Fact>}
          {w.severity && <Fact label="severity"><Severity level={w.severity} /></Fact>}
          {w.status && <Fact label="status">{STATUS[w.status] || w.status}</Fact>}
          {w.date && <Fact label="reported">{formatDate(w.date, true)}</Fact>}
        </dl>
      </header>

      <div className="prose" dangerouslySetInnerHTML={{ __html: w.html }} />

      <footer className="post-foot">
        <Link to="/writeups" className="back">
          <span className="back-arrow">&lt;-</span> all writeups
        </Link>
        <Link to="/" className="post-foot-home">ahmad faraz</Link>
      </footer>
    </article>
  );
}

function Fact({ label, children }) {
  return (
    <div className="fact">
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}
