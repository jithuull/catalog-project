import { useParams, Link } from "react-router-dom";
import { useTree } from "../useTree.js";
import { findProduct, imageUrl } from "../api.js";
import Breadcrumb from "../components/Breadcrumb.jsx";
import { Loading } from "./Home.jsx";
import { NotFound } from "./CategoryPage.jsx";

function Badge({ children, tone = "neutral" }) {
  const tones = {
    neutral: "bg-neutral-100 text-neutral-600",
    blue: "bg-blue-50 text-blue-700",
    purple: "bg-purple-50 text-purple-700",
    green: "bg-green-50 text-green-700",
  };
  return (
    <span className={`text-[11px] rounded px-1.5 py-0.5 ${tones[tone]}`}>{children}</span>
  );
}

export default function VariantsPage() {
  const { category, code } = useParams();
  const { loading, mock, root } = useTree();

  if (loading) return <Loading />;

  const prod = root && findProduct(root, category, code);
  if (!prod) return <NotFound label={`Product "${code}"`} />;

  return (
    <div>
      <Breadcrumb
        trail={[
          { label: category, to: `/c/${encodeURIComponent(category)}` },
          { label: code },
        ]}
      />

      <div className="my-6">
        <h1 className="text-2xl font-semibold tracking-tight">{code}</h1>
        <p className="text-sm text-neutral-500 mt-1">
          {prod.variantCount} variants {prod.weight ? `· ${prod.weight}` : ""}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {prod.variants.map((v) => (
          <Link
            key={v.key}
            to={`/c/${encodeURIComponent(category)}/${encodeURIComponent(code)}/${encodeURIComponent(v.key)}`}
            className="group rounded-lg border border-neutral-200 bg-white overflow-hidden hover:shadow-sm transition"
            style={{ borderWidth: "0.5px" }}
          >
            <div className="aspect-square bg-neutral-100 overflow-hidden">
              {v.jpegs[0] ? (
                <img
                  src={imageUrl(v.jpegs[0], mock)}
                  alt={v.key}
                  className="h-full w-full object-cover group-hover:scale-[1.02] transition"
                  loading="lazy"
                />
              ) : (
                <div className="h-full w-full flex items-center justify-center text-neutral-300 text-sm">
                  No image
                </div>
              )}
            </div>
            <div className="p-3">
              <div className="font-medium text-sm">{v.key}</div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <Badge tone="blue">{v.jpegs.length} JPEG</Badge>
                {v.raw && <Badge tone="purple">RAW</Badge>}
                {v.video && <Badge tone="green">Video</Badge>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
