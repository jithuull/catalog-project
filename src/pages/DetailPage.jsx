import { useState, useEffect, useRef } from "react";
import { useParams, Link } from "react-router-dom";
import { useTree } from "../useTree.js";
import { findProduct, findVariant, imageUrl, videoUrl } from "../api.js";
import Breadcrumb from "../components/Breadcrumb.jsx";
import { Loading } from "./Home.jsx";
import { NotFound } from "./CategoryPage.jsx";

// Ratings removed

export default function DetailPage() {
  const { category, code, variant } = useParams();
  const { loading, mock, root } = useTree();

  const v = root && findVariant(root, category, code, variant);
  const prod = root && findProduct(root, category, code);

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
    };
  }, []);

  // RAW CSS-transform zoom state
  const [rawZoomStyle, setRawZoomStyle] = useState({});

  const [scale, setScale] = useState(1);

  useEffect(() => {
    setSelectedJpeg(0);
    setScale(1);
  }, [variant]);

  const handleWheel = (e) => {
    e.preventDefault();
    setScale((prevScale) => {
      const step = e.deltaY < 0 ? 0.1 : -0.1;
      const newScale = Math.min(3, Math.max(0.5, prevScale + step));
      return parseFloat(newScale.toFixed(1));
    });
  };

  function handleMouseMoveRAF(e) {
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

  // CSS-transform zoom handlers for main JPEG
  const [zoomStyle, setZoomStyle] = useState({});

  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setZoomStyle({
      transformOrigin: `${x}% ${y}%`,
      transform: 'scale(2.5)',
      transition: 'transform 0.1s ease',
    });
  };

  const handleMouseLeave = () => {
    setZoomStyle({ transform: 'scale(1)', transition: 'transform 0.3s ease' });
  };

  const handleRawMouseMoveCSS = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setRawZoomStyle({
      transformOrigin: `${x}% ${y}%`,
      transform: 'scale(2.5)',
      transition: 'transform 0.1s ease',
    });
  };

  const handleRawMouseLeaveCSS = () => {
    setRawZoomStyle({ transform: 'scale(1)', transition: 'transform 0.3s ease' });
  };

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
            className="rounded-lg border border-neutral-200 bg-white overflow-hidden relative"
            style={{ borderWidth: "0.5px" }}
          >
            <div
              style={{ overflow: 'hidden', cursor: scale < 3 ? 'zoom-in' : 'zoom-out' }}
              onWheel={handleWheel}
              className="aspect-[4/1] bg-neutral-100 flex items-center justify-center"
            >
              {mainSrc ? (
                <img
                  src={mainSrc}
                  alt={`${variant} main`}
                  style={{
                    width: '100%',
                    display: 'block',
                    transform: `scale(${scale})`,
                    transformOrigin: 'center center',
                    transition: 'transform 0.1s ease',
                  }}
                />
              ) : (
                <span className="text-neutral-300 text-sm">No JPEG</span>
              )}
            </div>
            {scale !== 1 && (
              <button
                onClick={() => setScale(1)}
                className="absolute bottom-2 right-2 bg-white/90 hover:bg-white text-neutral-800 text-xs px-2.5 py-1 rounded shadow-sm border border-neutral-200 transition font-medium z-10"
                style={{ borderWidth: "0.5px" }}
              >
                Reset Zoom
              </button>
            )}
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
              {prod?.variants.map((variantItem, i) => (
                <Link
                  key={variantItem.key}
                  to={`/c/${encodeURIComponent(category)}/${encodeURIComponent(code)}/${encodeURIComponent(variantItem.key)}`}
                  className={`rounded-full border px-3 py-1 text-sm transition ${
                    variantItem.key === variant
                      ? "bg-neutral-900 text-white border-neutral-900"
                      : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50"
                  }`}
                  style={{ borderWidth: "0.5px" }}
                >
                  Version {i + 1}
                </Link>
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
                style={{ overflow: 'hidden', cursor: 'zoom-in' }}
                onMouseMove={handleRawMouseMoveCSS}
                onMouseLeave={handleRawMouseLeaveCSS}
                className="aspect-[4/1] bg-neutral-100 flex items-center justify-center"
              >
                {v.raw ? (
                  <img src={imageUrl(v.raw, mock)} alt="RAW" style={{ width: '100%', display: 'block', ...rawZoomStyle }} />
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
