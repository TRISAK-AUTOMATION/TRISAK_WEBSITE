import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// server/uploads — created on first run if it doesn't exist yet
export const uploadsDir = path.join(__dirname, "../../uploads");

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/svg+xml", "video/mp4", "application/pdf"]; // mp4: hero background videos; pdf: public documents (Contact Us vendor documents)

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, unique);
  },
});

function fileFilter(req, file, cb) {
  if (ALLOWED_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error("Only image files (jpg, png, webp, gif, svg), MP4 video or PDF are allowed"));
  }
}

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10 MB — hero backgrounds; sharp shrinks them after upload
});

// Re-encodes the just-uploaded file in place: caps its longest edge and
// re-compresses it, trading invisible quality loss for a meaningfully
// smaller file — without changing its filename/URL, so nothing else
// downstream needs to know this happened. Vector/animated formats
// (SVG, GIF) pass through untouched since resizing would break them.
const OPTIMIZE_MAX_DIMENSION = 2000;
// full-width hero photos (?size=hero): 2× a 1920px hero, sharp on 125–200% screens
const HERO_MAX_DIMENSION = 3840;
const OPTIMIZABLE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
// a lossy file under this size that needs no resizing is kept exactly as
// uploaded: compressing it again only adds blur for a few KB saved
const KEEP_LOSSY_UNDER_BYTES = 800 * 1024;

export async function optimizeUploadedImage(req, res, next) {
  if (!req.file || !OPTIMIZABLE_TYPES.has(req.file.mimetype)) return next();
  const filePath = req.file.path;
  try {
    const original = fs.readFileSync(filePath);
    let pipeline = sharp(original).rotate(); // rotate() auto-applies EXIF orientation
    const meta = await pipeline.metadata();
    const maxDim = req.query.size === "hero" ? HERO_MAX_DIMENSION : OPTIMIZE_MAX_DIMENSION;
    const needsResize = (meta.width || 0) > maxDim || (meta.height || 0) > maxDim;
    const lossy = req.file.mimetype !== "image/png";
    if (!needsResize && lossy && original.length < KEEP_LOSSY_UNDER_BYTES && (meta.orientation || 1) === 1) return next();
    if (needsResize) {
      pipeline = pipeline.resize({
        width: maxDim,
        height: maxDim,
        fit: "inside",
        withoutEnlargement: true,
      });
    }
    if (req.file.mimetype === "image/jpeg") pipeline = pipeline.jpeg({ quality: 82, mozjpeg: true });
    else if (req.file.mimetype === "image/png") pipeline = pipeline.png({ compressionLevel: 9 });
    else if (req.file.mimetype === "image/webp") pipeline = pipeline.webp({ quality: 82 });

    const optimized = await pipeline.toBuffer();
    // Only keep the optimized version if it's actually smaller — a
    // already-tiny/already-compressed source can grow slightly on
    // re-encode, and there's no benefit to swapping it in that case.
    if (optimized.length < original.length) {
      fs.writeFileSync(filePath, optimized);
      req.file.size = optimized.length;
    }
  } catch (err) {
    // Optimization is a nice-to-have — never block the upload over it.
    console.error("Image optimization skipped:", err.message);
  }
  next();
}
