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
    };
  }, []);


  useEffect(() => {
    setSelectedJpeg(0);
  }, [variant]);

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

  // Zoom scale state for scroll
  const [jpegScale, setJpegScale] = useState(1);
  const [jpegOrigin, setJpegOrigin] = useState({ x: 50, y: 50 });
  
  const [rawScale, setRawScale] = useState(1);
  const [rawOrigin, setRawOrigin] = useState({ x: 50, y: 50 });

  const handleMouseMove = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setJpegOrigin({ x, y });
    if (jpegScale === 1) setJpegScale(2.5);
  };

  const handleMouseLeave = () => {
    setJpegScale(1);
  };

  const jpegRef = useRef(null);
  const rawRef = useRef(null);

  useEffect(() => {
    const handleJpegWheel = (e) => {
      e.preventDefault();
      setJpegScale(prev => {
        const newScale = e.deltaY < 0 ? prev + 0.5 : prev - 0.5;
        return Math.max(1, Math.min(newScale, 10));
      });
    };

    const handleRawWheel = (e) => {
      e.preventDefault();
      setRawScale(prev => {
        const newScale = e.deltaY < 0 ? prev + 0.5 : prev - 0.5;
        return Math.max(1, Math.min(newScale, 10));
      });
    };

    const jEl = jpegRef.current;
    const rEl = rawRef.current;

    if (jEl) jEl.addEventListener('wheel', handleJpegWheel, { passive: false });
    if (rEl) rEl.addEventListener('wheel', handleRawWheel, { passive: false });

    return () => {
      if (jEl) jEl.removeEventListener('wheel', handleJpegWheel);
      if (rEl) rEl.removeEventListener('wheel', handleRawWheel);
    };
  }, [loading, v]);

  const handleRawMouseMoveCSS = (e) => {
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - left) / width) * 100;
    const y = ((e.clientY - top) / height) * 100;
    setRawOrigin({ x, y });
    if (rawScale === 1) setRawScale(2.5);
  };

  const handleRawMouseLeaveCSS = () => {
    setRawScale(1);
  };

  const zoomStyle = {
    transformOrigin: `${jpegOrigin.x}% ${jpegOrigin.y}%`,
    transform: `scale(${jpegScale})`,
    transition: 'transform 0.1s ease',
  };

  const rawZoomStyle = {
    transformOrigin: `${rawOrigin.x}% ${rawOrigin.y}%`,
    transform: `scale(${rawScale})`,
    transition: 'transform 0.1s ease',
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* LEFT: JPEG viewer */}
        <div className="space-y-4">
          <div
            className="rounded-lg border border-neutral-200 bg-white overflow-hidden"
            style={{ borderWidth: "0.5px" }}
          >
            <div
              ref={jpegRef}
              style={{ overflow: 'hidden', cursor: 'zoom-in' }}
              onMouseMove={handleMouseMove}
              onMouseLeave={handleMouseLeave}
              className="aspect-[3/2] bg-neutral-100 flex items-center justify-center"
            >
              {mainSrc ? (
                <img
                  src={mainSrc}
                  alt={`${variant} main`}
                  style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', ...zoomStyle }}
                />
              ) : (
                <span className="text-neutral-300 text-sm">No JPEG</span>
              )}
            </div>
          </div>

          {/* Thumbnail strip (shows all variant images) */}
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {v.jpegs.map((src, i) => (
              <button
                key={i}
                onClick={() => setSelectedJpeg(i)}
                className={`aspect-[3/2] rounded-md overflow-hidden border bg-neutral-100 transition ${
                  selectedJpeg === i ? "border-neutral-900 ring-1 ring-neutral-900" : "border-neutral-200 hover:border-neutral-400"
                }`}
                style={{ borderWidth: selectedJpeg === i ? "1px" : "0.5px" }}
              >
                <img src={imageUrl(src, mock)} alt={`thumb ${i + 1}`} className="h-full w-full object-cover" loading="lazy" />
              </button>
            ))}
            {v.jpegs.length === 0 && (
              <div
                className="col-span-full py-4 rounded-md border border-dashed border-neutral-200 flex items-center justify-center text-xs text-neutral-300"
                style={{ borderWidth: "0.5px" }}
              >
                No thumbnail images available
              </div>
            )}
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
                ref={rawRef}
                style={{ overflow: 'hidden', cursor: 'zoom-in' }}
                onMouseMove={handleRawMouseMoveCSS}
                onMouseLeave={handleRawMouseLeaveCSS}
                className="aspect-[3/2] bg-neutral-100 flex items-center justify-center"
              >
                {v.raw ? (
                  <img src={imageUrl(v.raw, mock)} alt="RAW" style={{ width: '100%', height: '100%', objectFit: 'contain', display: 'block', ...rawZoomStyle }} />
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
                <video src={videoUrl(v.video, mock)} controls className="w-full aspect-[3/2] object-contain bg-black" />
              ) : (
                <div className="aspect-[3/2] flex items-center justify-center text-neutral-500 text-sm">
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
