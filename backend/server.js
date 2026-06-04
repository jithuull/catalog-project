const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT ? parseInt(process.env.PORT, 10) : 3001;
const ROOT = process.env.CATALOG_PATH || "\\\\192.168.1.71\\sharedwork\\catalog\\";

// Enable CORS for http://localhost:5173
app.use(cors());

// Helper to check if directory
function isDir(p) {
  try {
    return fs.statSync(p).isDirectory();
  } catch {
    return false;
  }
}

// Helper to parse variant and image number from filenames
// E.g. "BA01-V2 1.jpg" -> variant: "V2", number: 1
// E.g. "BA01-V2.JPG" -> variant: "V2", number: 1
function parseFilename(filename) {
  const match = filename.match(/(?:-|_+|\s+|^)([vV]\d+)(?:\s+|_+|-|\.)?(\d+)?(?:\.[a-zA-Z0-9]+)?$/);
  if (match) {
    const variant = match[1].toUpperCase(); // Normalize to "V1", "V2" etc.
    const number = match[2] ? parseInt(match[2], 10) : 1;
    return { variant, number };
  }
  return null;
}

// Helper to extract image number for sorting
function getImgNumber(filePath) {
  const filename = path.basename(filePath);
  const parsed = parseFilename(filename);
  return parsed ? parsed.number : 0;
}

// GET /api/health
app.get("/api/health", (req, res) => {
  res.json({ status: "ok" });
});

// Recursive function to get all files in a directory, ignoring "afinity" and "affinity" folders
function getFilesRecursive(dirPath) {
  let results = [];
  if (!isDir(dirPath)) return results;

  try {
    const list = fs.readdirSync(dirPath);
    for (const file of list) {
      const filePath = path.join(dirPath, file);
      const stat = fs.statSync(filePath);

      if (stat.isDirectory()) {
        // Skip afinity/affinity folders
        if (/afinity|affinity/i.test(file)) {
          continue;
        }
        results = results.concat(getFilesRecursive(filePath));
      } else if (stat.isFile()) {
        results.push(filePath);
      }
    }
  } catch (err) {
    console.error(`Error reading directory ${dirPath}:`, err);
  }

  return results;
}

// GET /api/tree
app.get("/api/tree", (req, res) => {
  if (!fs.existsSync(ROOT)) {
    return res.status(404).json({
      error: `Root path ${ROOT} not found.`,
      categories: [],
    });
  }

  try {
    const categories = [];
    const catNames = fs.readdirSync(ROOT).sort();

    for (const catName of catNames) {
      if (/afinity|affinity/i.test(catName)) continue;
      const catPath = path.join(ROOT, catName);
      if (!isDir(catPath)) continue;

      const codes = [];
      const codeNames = fs.readdirSync(catPath).sort();

      for (const codeName of codeNames) {
        if (/afinity|affinity/i.test(codeName)) continue;
        const codePath = path.join(catPath, codeName);
        if (!isDir(codePath)) continue;

        const variants = [];
        const subDirs = fs.readdirSync(codePath).sort();

        for (const subDirName of subDirs) {
          if (/afinity|affinity/i.test(subDirName)) continue;
          const subDirPath = path.join(codePath, subDirName);
          if (!isDir(subDirPath)) continue;

          // Check if directory name ends with a variant pattern (v1, v2, v3 etc.)
          const match = subDirName.match(/(?:-|_+|\s+|^)([vV]\d+)$/i);
          if (match) {
            const variantName = match[1].toUpperCase(); // E.g., "V2"
            
            const jpgImages = [];
            const rawImages = [];

            // 1. Scan JPG directory recursively, avoiding afinity/affinity subfolders
            const jpgDirPath = path.join(subDirPath, "JPG");
            if (isDir(jpgDirPath)) {
              const jpgFiles = getFilesRecursive(jpgDirPath);
              for (const filePath of jpgFiles) {
                jpgImages.push(filePath);
              }
            }

            // 2. Scan RAW directory recursively, avoiding afinity/affinity subfolders
            const rawDirPath = path.join(subDirPath, "RAW");
            if (isDir(rawDirPath)) {
              const rawFiles = getFilesRecursive(rawDirPath);
              for (const filePath of rawFiles) {
                rawImages.push(filePath);
              }
            }

            // Sort JPG/RAW images by parsed image number
            jpgImages.sort((a, b) => getImgNumber(a) - getImgNumber(b));
            rawImages.sort((a, b) => getImgNumber(a) - getImgNumber(b));

            variants.push({
              variant: variantName,
              jpgImages,
              rawImages,
            });
          }
        }

        // Sort variants by name (V1, V2, V3 etc.)
        variants.sort((a, b) => {
          const matchA = a.variant.match(/\d+/);
          const matchB = b.variant.match(/\d+/);
          if (matchA && matchB) {
            return parseInt(matchA[0], 10) - parseInt(matchB[0], 10);
          }
          return a.variant.localeCompare(b.variant);
        });

        codes.push({
          code: codeName,
          variants,
        });
      }

      categories.push({
        name: catName,
        codes,
      });
    }

    res.json({ categories });
  } catch (error) {
    console.error("Error building tree:", error);
    res.status(500).json({ error: "Failed to scan catalog folder", details: error.message });
  }
});

// GET /api/image?path=
app.get("/api/image", (req, res) => {
  const p = req.query.path;
  if (!p) {
    return res.status(400).send("Missing path");
  }

  const absPath = path.resolve(p);
  if (!fs.existsSync(absPath)) {
    return res.status(404).send("File not found");
  }

  // Serve it explicitly as image/jpeg
  res.sendFile(absPath, {
    headers: {
      "Content-Type": "image/jpeg",
    },
  });
});

function startServer(port) {
  const server = app.listen(port, () => {
    console.log(`Express server running on port: ${port}`);
    console.log(`Root catalog path: ${ROOT}`);
  });

  server.on("error", (err) => {
    if (err && err.code === "EADDRINUSE") {
      console.warn(`Port ${port} in use, trying port ${port + 1}...`);
      // try next port
      startServer(port + 1);
    } else {
      console.error("Server error:", err);
      process.exit(1);
    }
  });
}

startServer(PORT);
