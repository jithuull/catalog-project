# SR Chains — Anklet Catalog (Windows, fully local)

A local React + Node.js app that reads your anklet photo/video folders directly
from disk (no database) and lets you browse categories, product codes, variants,
edited JPEG versions, RAW images, and videos — with per‑variant ratings saved in
your browser.

```
Frontend : React (Vite) + React Router  ->  http://localhost:5173
Backend  : Node.js + Express            ->  http://localhost:3001
```

---

## 1. Folder structure the app reads

Put your files on the **Desktop** in a folder called `SR_Chains`:

```
C:\Users\<YOUR-USERNAME>\Desktop\SR_Chains\
  JALAR\                       <- category (folder name = category name)
    JAL01\                     <- product code
      weight.txt               <- (optional) one line, e.g. "12.4g"
      JAL01-V1\                <- variant
        raw\                   <- exactly 1 RAW image file (.cr2/.nef/.arw/.dng/.jpg...)
        versions\              <- VERSION1.jpg, VERSION2.jpg ... (edited JPEGs)
        JAL01-V1.mp4           <- video file
      JAL01-V2\
        raw\
        versions\
        JAL01-V2.mp4
    JAL02\
      ...
  RASAKULA\
    RAS01\
      ...
```

Notes:
- **Category** = top-level folder name.
- **Product code** = next folder (JAL01, RAS01 …). Add an optional `weight.txt`
  inside it to show a weight.
- **Variant** = `<CODE>-V1`, `<CODE>-V2` … each with `raw\`, `versions\`, and a video.
- Supported images: `.jpg .jpeg .png .gif .webp .bmp`
- Supported RAW: `.cr2 .cr3 .nef .arw .dng .raf .orf .rw2 .raw` (falls back to any image in `raw\`)
- Supported video: `.mp4 .mov .avi .mkv .webm .m4v`

---

## 2. Install Node.js (one time)

1. Download the **LTS** installer from https://nodejs.org
2. Run it, accept defaults, finish.
3. Verify in **Command Prompt** (press `Win`, type `cmd`, Enter):
   ```
   node -v
   npm -v
   ```
   Both should print version numbers.

---

## 3. Get the project

Download/extract this project anywhere, e.g. `C:\Users\<YOU>\Desktop\sr-chains-app\`.
You'll see two parts:

```
sr-chains-app\
  backend\        <- Node.js + Express server
  src\            <- React frontend
  package.json    <- frontend
  README.md
```

---

## 4. Start the BACKEND (terminal #1)

```
cd C:\Users\<YOU>\Desktop\sr-chains-app\backend
npm install
npm start
```

You should see:
```
SR_Chains root: C:\Users\<YOU>\Desktop\SR_Chains
SR Chains backend listening on http://localhost:3001
```

**Folder path:** by default it reads `Desktop\SR_Chains`. To use a different
location, set an environment variable before starting:

```
set SR_CHAINS_PATH=D:\Work\SR_Chains
npm start
```

Test it: open http://localhost:3001/api/tree in a browser — you should see JSON.

---

## 5. Start the FRONTEND (terminal #2)

Open a **second** Command Prompt window:

```
cd C:\Users\<YOU>\Desktop\sr-chains-app
npm install
npm run dev
```

You should see a line like `Local: http://localhost:5173/`.
Open **http://localhost:5173** in your browser.

> Keep **both** terminals open while using the app.
> The frontend (5173) talks to the backend (3001) for the folder tree, images, and videos.

---

## 6. Using the app

- **Home** — grid of category cards with product counts. Use the search bar to
  filter by category name or product code.
- **Category** — grid of product codes with variant count + weight.
- **Variants** — grid of variants with `JPEG` / `RAW` / `Video` badges.
- **Variant detail**
  - Left: large JPEG viewer, 3‑image thumbnail strip, **Version 1 / Version 2 …**
    switcher pills, and **Perfect / Bad / Super** rating buttons.
  - Right: fixed **RAW** image panel + **video player**.
  - **Ratings are saved in your browser** (localStorage) per variant key.
- **Breadcrumb** at the top (Home / Category / Code / Variant) and a **Back**
  button work on every screen.

---

## 7. Building a static frontend (optional)

```
npm run build
```
Output goes to `dist\`. The backend must still run on port 3001 for images/videos.

---

## Troubleshooting

| Problem | Fix |
|--------|-----|
| Preview/sample data shown with an amber banner | Backend isn't running. Start it (step 4). |
| `SR_Chains folder not found` | Create `Desktop\SR_Chains` or set `SR_CHAINS_PATH`. |
| Images don't load | Confirm http://localhost:3001/api/tree returns JSON and paths exist. |
| Port already in use | Close the other program or change the port in the code. |
| RAW won't display | Browsers can't render camera RAW; put a `.jpg` preview in `raw\` instead. |

---

## API reference (backend)

| Method | Endpoint | Description |
|-------|----------|-------------|
| GET | `/api/tree` | Scans `SR_Chains` and returns the full JSON tree |
| GET | `/api/image?path=<absolute path>` | Serves an image file |
| GET | `/api/video?path=<absolute path>` | Streams a video file (supports range requests) |

CORS is enabled for `http://localhost:5173`.
