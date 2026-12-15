import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

import productsRoutes from "./routes/products.js";
import contactRoutes from "./routes/contact.js";
import adminRoutes from "./routes/admin.js";
import { uploadsDir } from "./middleware/upload.js";
import { serveUploadsAsWebp } from "./middleware/webpUploads.js";
import { autoLinkProducts, autoLinkAfterAdminWrites } from "./utils/seriesAutoLink.js";

dotenv.config();

// Last-resort safety net: Express 4 does NOT automatically catch errors
// thrown inside async route handlers, so a missed try/catch anywhere can
// otherwise fail completely silently (the request just hangs, and the
// client sees a generic "Failed to fetch"). This won't send a proper
// error response — every route handler is still expected to catch its
// own errors — but it at least logs clearly so the problem is visible
// instead of invisible.
process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED REJECTION — a route handler is missing a try/catch:", err);
});

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 4000;

// CLIENT_ORIGIN accepts a comma-separated list so the same server can serve
// both your local dev machine and other devices on the LAN, e.g.:
// CLIENT_ORIGIN=http://localhost:5173,http://192.168.1.23:5173
const allowedOrigins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((o) => o.trim());

const isSameHost = (origin, req) => {
  try {
    return new URL(origin).host === req.get("host");
  } catch {
    return false;
  }
};

app.use(
  cors((req, callback) => {
    const origin = req.get("origin");
    // no origin (curl, server-to-server) or the site itself (client/dist served
    // below, e.g. via the public tunnel domain) is always allowed
    if (!origin || isSameHost(origin, req) || allowedOrigins.includes(origin)) {
      callback(null, { origin: true });
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  })
);
app.use(express.json({ limit: "5mb" })); // generous enough for bulk product-import payloads

// This is a JSON API with no reason for a browser (or an in-between proxy)
// to ever cache a response — without this, a GET made right after a POST
// can return a stale cached copy under some browsers' default heuristic
// caching, which looks exactly like "the write didn't happen".
app.use("/api", (req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
});

// uploaded product images, served at http://<host>:<port>/uploads/<filename>
// Files named by the upload middleware (`<ms timestamp>-<random>.<ext>`)
// never change — a replaced image gets a new name — so browsers may keep
// them for a year without revalidating. Anything else (e.g. product
// documents stored under their own names) keeps the default revalidation.
const UNIQUE_UPLOAD = /^\d{13}-\d+\.[a-z0-9]+$/i;
app.use(
  "/uploads",
  (req, res, next) => {
    // set up front so the WebP copy and the original get the same caching
    if (UNIQUE_UPLOAD.test(path.basename(req.path))) {
      res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    }
    next();
  },
  serveUploadsAsWebp,
  express.static(uploadsDir)
);

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api", productsRoutes);
app.use("/api", contactRoutes);
// products ↔ series by model code: re-link after admin product / series writes
app.use("/api", autoLinkAfterAdminWrites);
app.use("/api", adminRoutes);

// the built React site (client/dist), so the whole site lives on one origin;
// any other GET falls back to index.html for client-side routes
const clientDist = path.join(__dirname, "../../client/dist");
app.use(express.static(clientDist));
app.get(/^\/(?!api\/|uploads\/).*/, (req, res, next) =>
  res.sendFile(path.join(clientDist, "index.html"), (err) => err && next())
);

app.use((req, res) => {
  res.status(404).json({ error: "Not found" });
});

// centralized error handler — catches multer errors (bad file type, too
// large, etc.) and anything passed to next(err), and returns JSON instead
// of Express's default HTML error page
app.use((err, req, res, next) => {
  if (!err) return next();
  console.error(err);
  const status = err.status || 400;
  res.status(status).json({ error: err.message || "Something went wrong" });
});

// listen on 0.0.0.0 (all network interfaces) so other machines on the LAN
// can reach this API using this machine's local IP, not just "localhost"
app.listen(PORT, "0.0.0.0", () => {
  console.log(`TRISAK API listening on http://0.0.0.0:${PORT}`);
  // catch up on products added while the server was down (or before 057)
  autoLinkProducts()
    .then((n) => n && console.log(`Linked ${n} product(s) to their series by model code`))
    .catch((err) => console.error("Series auto-link skipped:", err.message));
});
