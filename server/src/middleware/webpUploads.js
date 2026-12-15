import path from "path";
import fs from "fs/promises";
import { fileURLToPath } from "url";
import sharp from "sharp";
import { uploadsDir } from "./upload.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// WebP copies of uploaded JPEG/PNG images, made on first request. Kept outside
// uploadsDir so they are never listed or served under their own URL.
const cacheDir = path.join(__dirname, "../../.image-cache");
const CONVERTIBLE = /\.(png|jpe?g)$/i;
const inflight = new Map(); // one conversion per file, even under parallel requests

async function webpFor(src, srcMtime) {
  const rel = path.relative(uploadsDir, src);
  const out = path.join(cacheDir, rel + ".webp");
  try {
    if ((await fs.stat(out)).mtimeMs >= srcMtime) return out; // fresh
  } catch {}
  if (!inflight.has(out)) {
    const job = (async () => {
      await fs.mkdir(path.dirname(out), { recursive: true });
      const tmp = `${out}.${process.pid}.tmp`;
      await sharp(src).rotate().webp({ quality: 82 }).toFile(tmp);
      await fs.rename(tmp, out); // atomic: a reader never sees a half-written file
      return out;
    })().finally(() => inflight.delete(out));
    inflight.set(out, job);
  }
  return inflight.get(out);
}

// Mount before express.static on /uploads: same URL, smaller bytes for
// browsers that accept WebP; anything else falls through to the original.
export async function serveUploadsAsWebp(req, res, next) {
  if (req.method !== "GET" && req.method !== "HEAD") return next();
  if (!CONVERTIBLE.test(req.path)) return next();
  res.vary("Accept");
  // only on an explicit ask: browsers list image/webp for <img>, a bare */* gets the original
  if (!(req.get("Accept") || "").includes("image/webp")) return next();

  let src;
  try {
    src = path.join(uploadsDir, decodeURIComponent(req.path));
  } catch {
    return next();
  }
  if (!src.startsWith(uploadsDir + path.sep)) return next(); // no escaping uploadsDir

  try {
    const stat = await fs.stat(src);
    const out = await webpFor(src, stat.mtimeMs);
    // an already well-compressed JPEG can come out larger: keep the original then
    if ((await fs.stat(out)).size >= stat.size) return next();
    res.type("image/webp");
    res.sendFile(out, (err) => err && next()); // keeps a Cache-Control set earlier in the chain
  } catch {
    next(); // missing file or a broken image: let express.static answer as before
  }
}
