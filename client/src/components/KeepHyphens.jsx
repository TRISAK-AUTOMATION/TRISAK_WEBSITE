// a run of Latin letters, digits and □ joined by hyphens: "K3HB-V", "AI-Powered", "-SJ"
const HYPHENATED = /([A-Za-z0-9□.]*(?:-[A-Za-z0-9□.]+)+)/;

/**
 * Text whose hyphenated words ("AI-Powered", "ZP-LS600") never break at the hyphen; the rest wraps as usual.
 * Only the word itself is kept together, so Thai text next to it (no spaces) can still wrap.
 */
export default function KeepHyphens({ text }) {
  return String(text)
    .split(HYPHENATED)
    .map((part, i) => (i % 2 ? <span key={i} className="nowrap">{part}</span> : part));
}
