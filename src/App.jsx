import { HashRouter, Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home.jsx";
import CategoryPage from "./pages/CategoryPage.jsx";
import VariantsPage from "./pages/VariantsPage.jsx";
import DetailPage from "./pages/DetailPage.jsx";

export default function App() {
  return (
    <HashRouter>
      <div className="min-h-screen bg-neutral-50 text-neutral-900">
        <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/90 backdrop-blur" style={{ borderBottomWidth: "0.5px" }}>
          <div className="mx-auto max-w-6xl px-4 sm:px-6 h-[85px] flex items-center justify-between">
              <Link to="/" className="flex items-center gap-3">
                <img
                  src="/logo.jpg"
                  alt="SR Chains"
                  className="h-14 w-14 object-contain rounded-md"
                  width={56}
                  height={56}
                  style={{ imageRendering: 'auto' }}
                />
                <span className="font-semibold tracking-tight text-lg">SR Chains</span>
                <span className="text-neutral-400 text-sm hidden sm:inline">Anklet Catalog</span>
              </Link>
            <span className="text-xs text-neutral-400">localhost</span>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-4 sm:px-6 py-6">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/c/:category" element={<CategoryPage />} />
            <Route path="/c/:category/:code" element={<VariantsPage />} />
            <Route path="/c/:category/:code/:variant" element={<DetailPage />} />
          </Routes>
        </main>
      </div>
    </HashRouter>
  );
}
