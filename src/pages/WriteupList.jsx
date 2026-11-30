import { useEffect } from "react";
import { Link } from "../lib/router";
import { writeups, formatDate } from "../lib/writeups";
import Severity from "../components/Severity";
import { BASE_TITLE } from "./Home";

export default function WriteupList() {
  useEffect(() => {
    document.title = `write-ups · ${BASE_TITLE.split(" — ")[0]}`;
  }, []);

  return (
    <div className="page page--doc">
      <Link to="/" className="back">
        <span className="back-arrow">&lt;-</span> ahmad faraz
      </Link>

      <header className="doc-head">
        <h1 className="doc-title">
          <span className="tilde">~/</span>writeups
        </h1>
        <p className="doc-lede">
          Vulnerabilities I've found, how I found them, and how they got fixed. Every one was
          reported to the affected organisation before it was written up here.
        </p>
      </header>

      {writeups.length === 0 ? (
        <p className="empty">No write-ups yet. The first one is on its way.</p>
      ) : (
        <ul className="wu-list">
          {writeups.map((w) => (
            <li key={w.slug}>
              <Link to={`/writeups/${w.slug}`} className="wu-row">
                <span className="wu-main">
                  <span className="wu-title">{w.title}</span>
                  <span className="wu-sub">
                    {w.target}
                    {w.class && <> · {w.class}</>}
                  </span>
                </span>
                <span className="wu-side">
                  {w.draft && <span className="draft-tag">draft</span>}
                  <Severity level={w.severity} />
                  <span className="wu-date">{formatDate(w.date)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
