import { Link, useNavigate } from "react-router-dom";

export default function Breadcrumb({ trail }) {
  const navigate = useNavigate();

  return (
    <div className="flex items-center gap-3 flex-wrap">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 bg-white px-3 py-1.5 text-sm text-neutral-700 hover:bg-neutral-50 transition"
        style={{ borderWidth: "0.5px" }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
        Back
      </button>

      <nav className="flex items-center gap-1 text-sm flex-wrap">
        <Link to="/" className="text-neutral-500 hover:text-neutral-900 transition">
          Home
        </Link>
        {trail.map((item, i) => (
          <span key={i} className="flex items-center gap-1">
            <span className="text-neutral-300">/</span>
            {item.to ? (
              <Link to={item.to} className="text-neutral-500 hover:text-neutral-900 transition">
                {item.label}
              </Link>
            ) : (
              <span className="font-medium text-neutral-900">{item.label}</span>
            )}
          </span>
        ))}
      </nav>
    </div>
  );
}
