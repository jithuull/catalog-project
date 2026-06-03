import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { useTree } from "../useTree.js";

function MockNotice() {
  return (
    <div className="mb-5 rounded-md border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-800" style={{ borderWidth: "0.5px" }}>
      <strong>Preview mode:</strong> backend not detected. Showing sample data. Run{" "}
      <code className="rounded bg-amber-100 px-1">node server.js</code> on Windows to read your real{" "}
      <code className="rounded bg-amber-100 px-1">SR_Chains</code> folder.
    </div>
  );
}

export default function Home() {
  const { loading, mock, root } = useTree();
  const [q, setQ] = useState("");

  const results = useMemo(() => {
    if (!root) return [];
    const term = q.trim().toLowerCase();
    if (!term) {
      return root.categories.map((c) => ({ category: c, matchedCodes: null }));
    }
    return root.categories
      .map((c) => {
        const catMatch = c.name.toLowerCase().includes(term);
        const matchedCodes = c.products.filter((p) =>
          p.code.toLowerCase().includes(term)
        );
        if (catMatch || matchedCodes.length) {
          return { category: c, matchedCodes: catMatch ? null : matchedCodes };
        }
        return null;
      })
      .filter(Boolean);
  }, [root, q]);

  if (loading) return <Loading />;

  return (
    <div>
      {mock && <MockNotice />}

      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Categories</h1>
        <p className="text-sm text-neutral-500 mt-1">Browse anklet collections by category and product code.</p>
      </div>

      <div className="mb-6 relative max-w-md">
        <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="11" cy="11" r="8" />
          <path d="m21 21-4.3-4.3" />
        </svg>
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search categories or product codes…"
          className="w-full rounded-md border border-neutral-300 bg-white pl-9 pr-3 py-2 text-sm outline-none focus:border-neutral-900 transition"
          style={{ borderWidth: "0.5px" }}
        />
      </div>

      {results.length === 0 ? (
        <p className="text-sm text-neutral-500">No matches found.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {results.map(({ category, matchedCodes }) => (
            <CategoryCard key={category.name} category={category} matchedCodes={matchedCodes} />
          ))}
        </div>
      )}
    </div>
  );
}

function CategoryCard({ category, matchedCodes }) {
  return (
    <div
      className="rounded-lg border border-neutral-200 bg-white p-5 hover:shadow-sm transition"
      style={{ borderWidth: "0.5px" }}
    >
      <Link to={`/c/${encodeURIComponent(category.name)}`} className="block">
        <div className="flex items-start justify-between">
          <h2 className="text-lg font-semibold tracking-tight">{category.name}</h2>
          <span className="text-xs rounded-full bg-neutral-100 px-2 py-0.5 text-neutral-600">
            {category.productCount} products
          </span>
        </div>
        <p className="mt-2 text-sm text-neutral-500">
          {category.products.reduce((s, p) => s + p.variantCount, 0)} variants total
        </p>
      </Link>

      {matchedCodes && matchedCodes.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {matchedCodes.map((p) => (
            <Link
              key={p.code}
              to={`/c/${encodeURIComponent(category.name)}/${encodeURIComponent(p.code)}`}
              className="text-xs rounded border border-neutral-300 px-2 py-0.5 text-neutral-700 hover:bg-neutral-50"
              style={{ borderWidth: "0.5px" }}
            >
              {p.code}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export function Loading() {
  return (
    <div className="flex items-center justify-center py-24 text-sm text-neutral-400">
      <span className="animate-pulse">Loading…</span>
    </div>
  );
}
