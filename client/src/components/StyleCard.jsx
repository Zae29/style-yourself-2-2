import { Link } from "react-router-dom";
import { Photo, Stars } from "./ui.jsx";
import { money } from "../lib/format.js";

export default function StyleCard({ style, children }) {
  return (
    <Link to={`/styles/${style.id}`} className="card group overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="relative">
        <Photo src={style.image} alt={style.name} className="aspect-[4/5] w-full transition group-hover:opacity-95" />
        {typeof style.match === "number" && (
          <span className="absolute left-2 top-2 rounded-full bg-black/75 px-2 py-0.5 text-xs font-bold text-white">{style.match}% match</span>
        )}
      </div>
      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold">{style.name}</h3>
          <span className="chip">{style.category}</span>
        </div>
        <div className="mt-1 flex items-center gap-2 text-sm text-gray-600">
          {style.ratingCount > 0 ? <><Stars value={style.ratingAvg} size="text-sm" /> ({style.ratingCount})</> : <span>New</span>}
          {style.priceCents > 0 && <span className="ml-auto font-medium text-gray-900">from {money(style.priceCents)}</span>}
        </div>
        {children}
      </div>
    </Link>
  );
}
