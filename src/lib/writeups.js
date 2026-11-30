import { marked } from "marked";

// Every src/writeups/*.md becomes a post. Files starting with "_" are ignored.
// Posts with `draft: true` show on localhost only and are left out of production builds.
const files = import.meta.glob("../writeups/*.md", { query: "?raw", import: "default", eager: true });

function parse(raw) {
  const m = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return { meta: {}, body: raw };
  const meta = {};
  for (const line of m[1].split("\n")) {
    const i = line.indexOf(":");
    if (i === -1) continue;
    const key = line.slice(0, i).trim();
    let val = line.slice(i + 1).trim().replace(/^["']|["']$/g, "");
    if (val === "true") val = true;
    else if (val === "false") val = false;
    meta[key] = val;
  }
  return { meta, body: m[2] };
}

export const writeups = Object.entries(files)
  .filter(([path]) => !path.split("/").pop().startsWith("_"))
  .map(([path, raw]) => {
    const slug = path.split("/").pop().replace(/\.md$/, "");
    const { meta, body } = parse(raw);
    const rank = meta.rank != null ? Number(meta.rank) : Infinity;
    return { slug, ...meta, rank, draft: meta.draft === true, html: marked.parse(body) };
  })
  .filter((w) => import.meta.env.DEV || !w.draft)
  // Ordered by how hard the finding was to discover (rank 1 = hardest), then by recency.
  .sort((a, b) => a.rank - b.rank || (b.date || "0").localeCompare(a.date || "0"));

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export function formatDate(iso, long = false) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(iso || "");
  if (!m) return "undated";
  const month = MONTHS[Number(m[2]) - 1];
  return long && m[3] ? `${month} ${Number(m[3])}, ${m[1]}` : `${month} ${m[1]}`;
}
