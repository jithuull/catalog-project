// API helper for the SR Chains anklet catalog.
//
// In a real Windows deployment the Express backend (server.js) runs on
// http://localhost:3001 and serves the folder tree + images + video.
//
// When the backend is NOT reachable (for example in this hosted preview),
// the app falls back to bundled mock data so the UI can still be explored.

export let API_BASE = `http://${window.location.hostname}:3001`;

/* ----------------------------- Image / video URLs ----------------------------- */

export function imageUrl(absPath, mock) {
  if (mock) return absPath; // mock already holds a usable URL
  return `${API_BASE}/api/image?path=${encodeURIComponent(absPath)}`;
}

export function videoUrl(absPath, mock) {
  if (mock) return absPath;
  return `${API_BASE}/api/video?path=${encodeURIComponent(absPath)}`;
}

/* ------------------------------- Tree fetching -------------------------------- */

let cache = null;

export async function getTree() {
  if (cache) return cache;
  
  for (let port = 3001; port <= 3005; port++) {
    try {
      const controller = new AbortController();
      const t = setTimeout(() => controller.abort(), 10000); // Increased timeout to 10s for network drive
      const testBase = `http://${window.location.hostname}:${port}`;
      const res = await fetch(`${testBase}/api/tree`, { signal: controller.signal });
      clearTimeout(t);
      if (!res.ok) continue;
      
      API_BASE = testBase; // found the right port
      const data = await res.json();
      
      // Map the new backend schema to the format expected by the React frontend components
      const mappedCategories = (data.categories || []).map((cat) => {
        const products = (cat.codes || []).map((c) => {
          const variants = (c.variants || []).map((v) => {
            return {
              key: v.variant,
              jpegs: v.jpgImages || [],
              raw: (v.rawImages && v.rawImages[0]) || null,
              video: null
            };
          });
          return {
            code: c.code,
            weight: null,
            variantCount: variants.length,
            variants
          };
        });
        return {
          name: cat.name,
          productCount: products.length,
          products
        };
      });

      cache = { mock: false, root: { categories: mappedCategories } };
      return cache;
    } catch (err) {
      // Continue to next port if fetch fails
      console.warn(`Fetch failed on port ${port}`);
    }
  }

  console.error("Fetch tree error on all ports, falling back to mock.");
  cache = { mock: true, root: MOCK_TREE };
  return cache;
}

/* --------------------------------- Mock data --------------------------------- */
// Shape mirrors what server.js returns from /api/tree.
//
// {
//   categories: [
//     { name, productCount, products: [
//        { code, weight, variantCount, variants: [
//           { key, jpegs:[absPath...], raw: absPath|null, video: absPath|null }
//        ]}
//     ]}
//   ]
// }

const img = (seed) =>
  `https://picsum.photos/seed/${seed}/900/900`;

function mkVariant(code, v, jcount) {
  const jpegs = [];
  for (let i = 1; i <= jcount; i++) jpegs.push(img(`${code}-V${v}-${i}`));
  return {
    key: `${code}-V${v}`,
    jpegs,
    raw: img(`${code}-V${v}-raw`),
    video: "https://www.w3schools.com/html/mov_bbb.mp4",
  };
}

function mkProduct(code, variants, weight) {
  const vs = [];
  for (let v = 1; v <= variants; v++) {
    vs.push(mkVariant(code, v, 2 + ((v + code.length) % 2)));
  }
  return { code, weight, variantCount: vs.length, variants: vs };
}

const MOCK_TREE = {
  categories: [
    {
      name: "JALAR",
      products: [
        mkProduct("JAL01", 3, "12.4g"),
        mkProduct("JAL02", 2, "10.1g"),
        mkProduct("JAL03", 4, "14.8g"),
        mkProduct("JAL04", 1, null),
      ],
    },
    {
      name: "RASAKULA",
      products: [
        mkProduct("RAS01", 2, "9.6g"),
        mkProduct("RAS02", 3, "11.2g"),
        mkProduct("RAS03", 2, "8.9g"),
      ],
    },
    {
      name: "PAYAL",
      products: [
        mkProduct("PAY01", 2, "15.3g"),
        mkProduct("PAY02", 1, "7.7g"),
      ],
    },
    {
      name: "KOLUSU",
      products: [
        mkProduct("KOL01", 3, "13.0g"),
        mkProduct("KOL02", 2, "10.5g"),
        mkProduct("KOL03", 1, null),
        mkProduct("KOL04", 2, "12.2g"),
      ],
    },
  ],
};

MOCK_TREE.categories.forEach((c) => (c.productCount = c.products.length));

/* ------------------------------ Lookup helpers ------------------------------- */

export function findCategory(root, name) {
  return root.categories.find((c) => c.name === name);
}

export function findProduct(root, catName, code) {
  const cat = findCategory(root, catName);
  return cat ? cat.products.find((p) => p.code === code) : null;
}

export function findVariant(root, catName, code, key) {
  const prod = findProduct(root, catName, code);
  return prod ? prod.variants.find((v) => v.key === key) : null;
}
