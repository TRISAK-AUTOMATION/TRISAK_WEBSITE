/** Text whose hyphenated words ("AI-Powered", "ZP-LS600") never break at the hyphen; other words wrap as usual. */
export default function KeepHyphens({ text }) {
  return String(text)
    .split(" ")
    .map((w, i) => (
      <span key={i} className={w.includes("-") ? "nowrap" : undefined}>
        {i > 0 ? ` ${w}` : w}
      </span>
    ));
}
