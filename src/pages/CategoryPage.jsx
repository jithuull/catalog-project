import { useParams, Link } from "react-router-dom";
import { useTree } from "../useTree.js";
import { findCategory } from "../api.js";
import Breadcrumb from "../components/Breadcrumb.jsx";
import { Loading } from "./Home.jsx";

export default function CategoryPage() {
  const { category } = useParams();
  const { loading, root } = useTree();

  if (loading) return <Loading />;

  const cat = root && findCategory(root, category);
  if (!cat) return <NotFound label={`Category "${category}"`} />;

  return (
    <div>
      <Breadcrumb trail={[{ label: category }]} />

      <div className="my-6">
        <h1 className="text-2xl font-semibold tracking-tight">{category}</h1>
        <p className="text-sm text-neutral-500 mt-1">{cat.products.length} product codes</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cat.products.map((p) => (
          <Link
            key={p.code}
            to={`/c/${encodeURIComponent(category)}/${encodeURIComponent(p.code)}`}
            className="rounded-lg border border-neutral-200 bg-white p-4 hover:shadow-sm transition"
            style={{ borderWidth: "0.5px" }}
          >
            <div className="flex items-center justify-between">
              <h2 className="font-semibold tracking-tight">{p.code}</h2>
              <span className="text-[11px] rounded-full bg-neutral-100 px-2 py-0.5 text-neutral-600">
                {p.variantCount} var
              </span>
            </div>
            <p className="mt-2 text-sm text-neutral-500">
              {p.weight ? `Weight: ${p.weight}` : "Weight: —"}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function NotFound({ label }) {
  return (
    <div>
      <Breadcrumb trail={[]} />
      <div className="py-20 text-center">
        <p className="text-neutral-500">{label} not found.</p>
        <Link to="/" className="text-sm text-neutral-900 underline mt-2 inline-block">
          Go home
        </Link>
      </div>
    </div>
  );
}
