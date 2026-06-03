import { useState, useEffect } from "react";
import { useParams } from "react-router-dom";
import { useTree } from "../useTree.js";
import { findVariant, imageUrl, videoUrl } from "../api.js";
import Breadcrumb from "../components/Breadcrumb.jsx";
import { Loading } from "./Home.jsx";
import { NotFound } from "./CategoryPage.jsx";

const RATINGS = [
  { id: "perfect", label: "Perfect", active: "bg-green-600 text-white border-green-600", idle: "text-green-700 border-green-300 hover:bg-green-50" },
  { id: "bad", label: "Bad", active: "bg-red-600 text-white border-red-600", idle: "text-red-700 border-red-300 hover:bg-red-50" },
  { id: "super", label: "Super", active: "bg-indigo-600 text-white border-indigo-600", idle: "text-indigo-700 border-indigo-300 hover:bg-indigo-50" },
];

function ratingKey(variantKey) {
  return `srchains:rating:${variantKey}`;
}

export default function DetailPage() {
  const { category, code, variant } = useParams();
  const { loading, mock, root } = useTree();

  const v = root && findVariant(root, category, code, variant);

  const [selectedJpeg, setSelectedJpeg] = useState(0);
  const [rating, setRating] = useState(null);

  useEffect(() => {
    setSelectedJpeg(0);
    if (variant) {
      const stored = localStorage.getItem(ratingKey(variant));
      setRating(stored || null);
    }
  }, [variant]);

  function chooseRating(id) {
    const next = rating === id ? null : id;
    setRating(next);
    if (next) localStorage.setItem(ratingKey(variant), next);
    else localStorage.removeItem(ratingKey(variant));
  }

  if (loading) return <Loading />;
  if (!v) return <NotFound label={`Variant "${variant}"`} />;

  const mainSrc = v.jpegs[selectedJpeg] ? imageUrl(v.jpegs[selectedJpeg], mock) : null;

  return (
    <div>
      <Breadcrumb
        trail={[
          { label: category, to: `/c/${encodeURIComponent(category)}` },
          { label: code, to: `/c/${encodeURIComponent(category)}/${encodeURIComponent(code)}` },
          { label: variant },
        ]}
      />

      <div className="my-6 flex items-center justify-between flex-wrap gap-2">
        <h1 className="text-2xl font-semibold tracking-tight">{variant}</h1>
        {rating && (
          <span className="text-xs text-neutral-500">
            Saved rating: <span className="font-medium capitalize text-neutral-800">{rating}</span>
          </span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: JPEG viewer */}
        <div className="lg:col-span-2 space-y-4">
          <div
            className="rounded-lg border border-neutral-200 bg-white overflow-hidden"
            style={{ borderWidth: "0.5px" }}
          >
            <div className="aspect-square bg-neutral-100 flex items-center justify-center">
              {mainSrc ? (
                <img src={mainSrc} alt={`${variant} main`} className="h-full w-full object-contain" />
              ) : (
                <span className="text-neutral-300 text-sm">No JPEG</span>
              )}
            </div>
          </div>

          {/* Thumbnail strip (up to 3) */}
          <div className="grid grid-cols-3 gap-3">
            {v.jpegs.slice(0, 3).map((src, i) => (
              <button
                key={i}
                onClick={() => setSelectedJpeg(i)}
                className={`aspect-square rounded-md overflow-hidden border bg-neutral-100 transition ${
                  selectedJpeg === i ? "border-neutral-900 ring-1 ring-neutral-900" : "border-neutral-200 hover:border-neutral-400"
                }`}
                style={{ borderWidth: selectedJpeg === i ? "1px" : "0.5px" }}
              >
                <img src={imageUrl(src, mock)} alt={`thumb ${i + 1}`} className="h-full w-full object-cover" loading="lazy" />
              </button>
            ))}
            {Array.from({ length: Math.max(0, 3 - v.jpegs.length) }).map((_, i) => (
              <div
                key={`empty-${i}`}
                className="aspect-square rounded-md border border-dashed border-neutral-200 flex items-center justify-center text-[11px] text-neutral-300"
                style={{ borderWidth: "0.5px" }}
              >
                empty
              </div>
            ))}
          </div>

          {/* Version switcher pills */}
          <div>
            <div className="text-xs font-medium text-neutral-500 mb-2">Versions</div>
            <div className="flex flex-wrap gap-2">
              {v.jpegs.map((_, i) => (
                <button
                  key={i}
                  onClick={() => setSelectedJpeg(i)}
                  className={`rounded-full border px-3 py-1 text-sm transition ${
                    selectedJpeg === i
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50"
                  }`}
                  style={{ borderWidth: "0.5px" }}
                >
                  Version {i + 1}
                </button>
              ))}
            </div>
          </div>

          {/* Rating buttons */}
          <div>
            <div className="text-xs font-medium text-neutral-500 mb-2">Rate this variant</div>
            <div className="flex flex-wrap gap-2">
              {RATINGS.map((r) => (
                <button
                  key={r.id}
                  onClick={() => chooseRating(r.id)}
                  className={`rounded-md border px-4 py-1.5 text-sm font-medium transition ${
                    rating === r.id ? r.active : `bg-white ${r.idle}`
                  }`}
                  style={{ borderWidth: rating === r.id ? "1px" : "0.5px" }}
                >
                  {r.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-neutral-400">Saved to your browser (localStorage) by variant.</p>
          </div>
        </div>

        {/* RIGHT: RAW + Video */}
        <div className="space-y-6">
          <div>
            <div className="text-xs font-medium text-neutral-500 mb-2">RAW (original, fixed)</div>
            <div
              className="rounded-lg border border-neutral-200 bg-white overflow-hidden"
              style={{ borderWidth: "0.5px" }}
            >
              <div className="aspect-square bg-neutral-100 flex items-center justify-center">
                {v.raw ? (
                  <img src={imageUrl(v.raw, mock)} alt="RAW" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-neutral-300 text-sm">No RAW file</span>
                )}
              </div>
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-neutral-500 mb-2">Video</div>
            <div
              className="rounded-lg border border-neutral-200 bg-black overflow-hidden"
              style={{ borderWidth: "0.5px" }}
            >
              {v.video ? (
                <video src={videoUrl(v.video, mock)} controls className="w-full aspect-square object-contain bg-black" />
              ) : (
                <div className="aspect-square flex items-center justify-center text-neutral-500 text-sm">
                  No video file
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
