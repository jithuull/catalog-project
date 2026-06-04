import { HashRouter, Routes, Route, Link } from "react-router-dom";
import Home from "./pages/Home.jsx";
import CategoryPage from "./pages/CategoryPage.jsx";
import VariantsPage from "./pages/VariantsPage.jsx";
import DetailPage from "./pages/DetailPage.jsx";
import logo from "./logo.jpg";

export default function App() {
  return (
    <HashRouter>
      <div className="min-h-screen bg-neutral-50 text-neutral-900">
        <header className="sticky top-0 z-20 border-b border-neutral-200 bg-white/90 backdrop-blur" style={{ borderBottomWidth: "0.5px" }}>
            <div className="mx-auto max-w-6xl px-4 sm:px-6 h-14 flex items-center justify-between">
            <Link to="/" className="flex items-center gap-2">
              <img src={logo} alt="SR Chains" className="h-7 w-7 object-cover rounded-md" />
              <span className="font-semibold tracking-tight">SR Chains</span>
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
