import { useState, useEffect, useRef } from "react";
import { useParams } from "react-router-dom";
import { useTree } from "../useTree.js";
import { findVariant, imageUrl, videoUrl } from "../api.js";
import Breadcrumb from "../components/Breadcrumb.jsx";
import { Loading } from "./Home.jsx";
import { NotFound } from "./CategoryPage.jsx";

// Ratings removed

export default function DetailPage() {
  const { category, code, variant } = useParams();
  const { loading, mock, root } = useTree();

  const v = root && findVariant(root, category, code, variant);

  const [selectedJpeg, setSelectedJpeg] = useState(0);

  // Zoom-on-hover state
  const containerRef = useRef(null);
  const rafRef = useRef(null);
  const mouseRef = useRef({ xPercent: 50, yPercent: 50 });
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomPos, setZoomPos] = useState({ xPercent: 50, yPercent: 50 });
  const ZOOM_LEVEL = 2.5; // 2x-3x as requested

  useEffect(() => {
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      if (rawRafRef.current) cancelAnimationFrame(rawRafRef.current);
    };
  }, []);

  // RAW zoom refs/state
  const rawContainerRef = useRef(null);
  const rawRafRef = useRef(null);
  const rawMouseRef = useRef({ xPercent: 50, yPercent: 50 });
  const [rawIsZoomed, setRawIsZoomed] = useState(false);
  const [rawZoomPos, setRawZoomPos] = useState({ xPercent: 50, yPercent: 50 });

  useEffect(() => {
    setSelectedJpeg(0);
  }, [variant]);

  function handleMouseMove(e) {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xPercent = Math.max(0, Math.min(100, (x / rect.width) * 100));
    const yPercent = Math.max(0, Math.min(100, (y / rect.height) * 100));
    mouseRef.current = { xPercent, yPercent };
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        setZoomPos(mouseRef.current);
        rafRef.current = null;
      });
    }
  }

  function handleRawMouseMove(e) {
    const el = rawContainerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const xPercent = Math.max(0, Math.min(100, (x / rect.width) * 100));
    const yPercent = Math.max(0, Math.min(100, (y / rect.height) * 100));
    rawMouseRef.current = { xPercent, yPercent };
    if (!rawRafRef.current) {
      rawRafRef.current = requestAnimationFrame(() => {
        setRawZoomPos(rawMouseRef.current);
        rawRafRef.current = null;
      });
    }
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
        
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* LEFT: JPEG viewer */}
        <div className="lg:col-span-2 space-y-4">
          <div
            className="rounded-lg border border-neutral-200 bg-white overflow-hidden"
            style={{ borderWidth: "0.5px" }}
          >
            <div
              ref={containerRef}
              onMouseMove={handleMouseMove}
              onMouseEnter={() => setIsZoomed(true)}
              onMouseLeave={() => setIsZoomed(false)}
              className="relative aspect-[4/1] bg-neutral-100 flex items-center justify-center"
            >
              {mainSrc ? (
                <img src={mainSrc} alt={`${variant} main`} className="h-full w-full object-contain" />
              ) : (
                <span className="text-neutral-300 text-sm">No JPEG</span>
              )}

              {/* Zoom box (separate panel to the right) */}
              {isZoomed && mainSrc && (
                <div className="absolute top-0 left-full ml-4 w-96 h-24 overflow-hidden rounded-md border bg-white z-50">
                  <div
                    style={{
                      width: "100%",
                      height: "100%",
                      backgroundImage: `url(${mainSrc})`,
                      backgroundRepeat: "no-repeat",
                      backgroundSize: `${ZOOM_LEVEL * 100}%`,
                      backgroundPosition: `${zoomPos.xPercent}% ${zoomPos.yPercent}%`,
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Thumbnail strip (up to 3) */}
          <div className="grid grid-cols-3 gap-3">
            {v.jpegs.slice(0, 3).map((src, i) => (
              <button
                key={i}
                onClick={() => setSelectedJpeg(i)}
                className={`aspect-[4/1] rounded-md overflow-hidden border bg-neutral-100 transition ${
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
                className="aspect-[4/1] rounded-md border border-dashed border-neutral-200 flex items-center justify-center text-[11px] text-neutral-300"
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

          
        </div>

        {/* RIGHT: RAW + Video */}
        <div className="space-y-6">
          <div>
            <div className="text-xs font-medium text-neutral-500 mb-2">RAW (original, fixed)</div>
            <div
              className="rounded-lg border border-neutral-200 bg-white overflow-hidden"
              style={{ borderWidth: "0.5px" }}
            >
              <div
                ref={rawContainerRef}
                onMouseMove={handleRawMouseMove}
                onMouseEnter={() => setRawIsZoomed(true)}
                onMouseLeave={() => setRawIsZoomed(false)}
                className="relative aspect-[4/1] bg-neutral-100 flex items-center justify-center"
              >
                {v.raw ? (
                  <img src={imageUrl(v.raw, mock)} alt="RAW" className="h-full w-full object-contain" />
                ) : (
                  <span className="text-neutral-300 text-sm">No RAW file</span>
                )}

                {rawIsZoomed && v.raw && (
                  <div className="absolute top-0 left-full ml-4 w-72 h-20 overflow-hidden rounded-md border bg-white z-50">
                    <div
                      style={{
                        width: "100%",
                        height: "100%",
                        backgroundImage: `url(${imageUrl(v.raw, mock)})`,
                        backgroundRepeat: "no-repeat",
                        backgroundSize: `${ZOOM_LEVEL * 100}%`,
                        backgroundPosition: `${rawZoomPos.xPercent}% ${rawZoomPos.yPercent}%`,
                      }}
                    />
                  </div>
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
                <video src={videoUrl(v.video, mock)} controls className="w-full aspect-[4/1] object-contain bg-black" />
              ) : (
                <div className="aspect-[4/1] flex items-center justify-center text-neutral-500 text-sm">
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
