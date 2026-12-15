// Which part of a cropped photo stays in view, as set with the admin's
// position frame: a CSS position string "X% Y%" (0–100 each).
// Anything else is dropped (null = centred). See migration 070.

const POSITION_RE = /^(\d{1,3})% (\d{1,3})%$/;

/** "X% Y%" when valid, else null. */
export function cleanPosition(value) {
  const m = typeof value === "string" && value.trim().match(POSITION_RE);
  return m && Number(m[1]) <= 100 && Number(m[2]) <= 100 ? `${m[1]}% ${m[2]}%` : null;
}

/** Positions in slot order (one per photo), as JSON text; "" = centred. */
export function cleanPositionList(raw, max = 12) {
  let list = raw;
  if (typeof list === "string") {
    try {
      list = JSON.parse(list);
    } catch {
      list = [];
    }
  }
  return JSON.stringify((Array.isArray(list) ? list : []).slice(0, max).map((p) => cleanPosition(p) || ""));
}

/** Positions keyed by photo URL ({ url: "X% Y%" }), as JSON text. */
export function cleanPositionMap(raw, urls) {
  let map = raw;
  if (typeof map === "string") {
    try {
      map = JSON.parse(map);
    } catch {
      map = {};
    }
  }
  const out = {};
  if (map && typeof map === "object" && !Array.isArray(map)) {
    for (const url of urls) {
      const pos = cleanPosition(map[url]);
      if (pos) out[url] = pos;
    }
  }
  return JSON.stringify(out);
}
