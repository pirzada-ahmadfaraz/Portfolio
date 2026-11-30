export default function Severity({ level }) {
  if (!level) return null;
  return <span className={`sev sev--${level}`}>{level}</span>;
}
