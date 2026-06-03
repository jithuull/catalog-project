/* =============================================================================
 * SR Chains — Anklet Catalog backend
 * -----------------------------------------------------------------------------
 * Express server that reads the SR_Chains folder on the Windows Desktop and
 * exposes it as JSON, plus serves images and streams videos.
 *
 *   Folder layout it expects (USERNAME = current Windows user):
 *
 *   C:\Users\<USERNAME>\Desktop\SR_Chains\
 *     JALAR\                          <- category
 *       JAL01\                        <- product code (may contain weight.txt)
 *         JAL01-V1\                   <- variant
 *           raw\         -> 1 RAW file
 *           versions\    -> VERSION1.jpg, VERSION2.jpg ...
 *           JAL01-V1.mp4 -> video
 *
 * Endpoints:
 *   GET /api/tree                 full JSON tree
 *   GET /api/image?path=<abs>     serve an image file by absolute path
 *   GET /api/video?path=<abs>     stream a video file by absolute path
 * ===========================================================================*/

const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const os = require("os");

const app = express();
const PORT = 3001;

/* --------------------------------------------------------------------------
 * Resolve the root SR_Chains folder.
 * By default: C:\Users\<USERNAME>\Desktop\SR_Chains
 * Override with the SR_CHAINS_PATH environment variable if your folder lives
 * somewhere else, e.g.:   set SR_CHAINS_PATH=D:\Work\SR_Chains
 * ------------------------------------------------------------------------ */
const ROOT =
  process.env.SR_CHAINS_PATH ||
  path.join(os.homedir(), "Desktop", "SR_Chains");

console.log("SR_Chains root:", ROOT);

/* ----------------------------------- CORS ------------------------------- */
app.use(
  cors({
    origin: ["http://localhost:5173", "http://127.0.0.1:5173"],
  })
);

/* ------------------------------ Helpers --------------------------------- */

const IMAGE_EXT = [".jpg", ".jpeg", ".png", ".gif", ".webp", ".bmp"];
const RAW_EXT = [".cr2", ".cr3", ".nef", ".arw", ".dng", ".raf", ".orf", ".rw2", ".raw"];
const VIDEO_EXT = [".mp4", ".mov", ".avi", ".mkv", ".webm", ".m4v"];

function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

function listDirs(p) {
  if (!isDir(p)) return [];
  return fs
    .readdirSync(p, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

function listFiles(p) {
  if (!isDir(p)) return [];
  return fs
    .readdirSync(p, { withFileTypes: true })
    .filter((d) => d.isFile())
    .map((d) => d.name)
    .sort();
}

function hasExt(name, exts) {
  return exts.includes(path.extname(name).toLowerCase());
}

/* Read an optional weight.txt placed inside a product code folder. */
function readWeight(codePath) {
  const wf = path.join(codePath, "weight.txt");
  try {
    if (fs.existsSync(wf)) {
      const txt = fs.readFileSync(wf, "utf8").trim();
      return txt || null;
    }
  } catch {
    /* ignore */
  }
  return null;
}

/* Build a single variant object. */
function buildVariant(variantPath, key) {
  const rawDir = path.join(variantPath, "raw");
  const versionsDir = path.join(variantPath, "versions");

  // JPEGs / edited images from the versions folder.
  const jpegs = listFiles(versionsDir)
    .filter((f) => hasExt(f, IMAGE_EXT))
    .map((f) => path.join(versionsDir, f));

  // RAW image (first matching file in raw folder).
  const rawFiles = listFiles(rawDir);
  let raw = null;
  const rawMatch =
    rawFiles.find((f) => hasExt(f, RAW_EXT)) ||
    rawFiles.find((f) => hasExt(f, IMAGE_EXT)); // fall back to any image
  if (rawMatch) raw = path.join(rawDir, rawMatch);

  // Video — sits directly inside the variant folder.
  const videoFile = listFiles(variantPath).find((f) => hasExt(f, VIDEO_EXT));
  const video = videoFile ? path.join(variantPath, videoFile) : null;

  return { key, jpegs, raw, video };
}

/* Scan the entire tree from disk. */
function buildTree() {
  const categories = [];

  for (const catName of listDirs(ROOT)) {
    const catPath = path.join(ROOT, catName);
    const products = [];

    for (const code of listDirs(catPath)) {
      const codePath = path.join(catPath, code);
      const variants = [];

      for (const variantName of listDirs(codePath)) {
        const variantPath = path.join(codePath, variantName);
        variants.push(buildVariant(variantPath, variantName));
      }

      products.push({
        code,
        weight: readWeight(codePath),
        variantCount: variants.length,
        variants,
      });
    }

    categories.push({
      name: catName,
      productCount: products.length,
      products,
    });
  }

  return { categories };
}

/* -------------------------------- Routes -------------------------------- */

app.get("/api/tree", (req, res) => {
  if (!isDir(ROOT)) {
    return res.status(404).json({
      error: `SR_Chains folder not found at: ${ROOT}`,
      hint: "Create the folder on your Desktop or set SR_CHAINS_PATH.",
    });
  }
  try {
    res.json(buildTree());
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to scan folder", detail: String(err) });
  }
});

/* Only allow serving files that live inside ROOT (basic path safety). */
function safeInsideRoot(absPath) {
  const resolved = path.resolve(absPath);
  return resolved.startsWith(path.resolve(ROOT));
}

app.get("/api/image", (req, res) => {
  const p = req.query.path;
  if (!p) return res.status(400).send("Missing path");
  const abs = path.resolve(p);
  if (!safeInsideRoot(abs)) return res.status(403).send("Forbidden");
  if (!fs.existsSync(abs)) return res.status(404).send("Not found");
  res.sendFile(abs);
});

app.get("/api/video", (req, res) => {
  const p = req.query.path;
  if (!p) return res.status(400).send("Missing path");
  const abs = path.resolve(p);
  if (!safeInsideRoot(abs)) return res.status(403).send("Forbidden");
  if (!fs.existsSync(abs)) return res.status(404).send("Not found");

  const stat = fs.statSync(abs);
  const fileSize = stat.size;
  const range = req.headers.range;
  const ext = path.extname(abs).toLowerCase();
  const mime =
    ext === ".webm" ? "video/webm" : ext === ".mov" ? "video/quicktime" : "video/mp4";

  if (range) {
    const parts = range.replace(/bytes=/, "").split("-");
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    const chunkSize = end - start + 1;
    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": chunkSize,
      "Content-Type": mime,
    });
    fs.createReadStream(abs, { start, end }).pipe(res);
  } else {
    res.writeHead(200, {
      "Content-Length": fileSize,
      "Content-Type": mime,
      "Accept-Ranges": "bytes",
    });
    fs.createReadStream(abs).pipe(res);
  }
});

app.get("/", (req, res) => {
  res.send("SR Chains backend is running. Try GET /api/tree");
});

app.listen(PORT, () => {
  console.log(`SR Chains backend listening on http://localhost:${PORT}`);
});
