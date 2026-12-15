// Which part of a cropped photo stays in view, saved by the admin's
// position frame as a CSS position string "X% Y%" (0–100 each).
// Empty / anything else = centred.

const POSITION_RE = /^(\d{1,3})% (\d{1,3})%$/;

/** "X% Y%" when valid, else null (centred). */
export function cleanPosition(value) {
  const m = typeof value === "string" && value.trim().match(POSITION_RE);
  return m && Number(m[1]) <= 100 && Number(m[2]) <= 100 ? `${m[1]}% ${m[2]}%` : null;
}

/** "X% Y%" -> { x, y } (centre when unset). */
export function parsePosition(value) {
  const m = cleanPosition(value)?.match(POSITION_RE);
  return m ? { x: Number(m[1]), y: Number(m[2]) } : { x: 50, y: 50 };
}

/** { x, y } -> "X% Y%" */
export const formatPosition = ({ x, y }) => `${Math.round(x)}% ${Math.round(y)}%`;

/** Inline style for an <img>/<video> with object-fit: cover. */
export const objectPositionStyle = (value) => {
  const pos = cleanPosition(value);
  return pos ? { objectPosition: pos } : undefined;
};

/** Inline style for a background-image layer. */
export const backgroundPositionStyle = (value) => {
  const pos = cleanPosition(value);
  return pos ? { backgroundPosition: pos } : {};
};
