import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import { money } from "../lib/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import TryOn from "../components/TryOn.jsx";
import Reviews from "../components/Reviews.jsx";
import { Alert, PageLoader, Photo, Stars } from "../components/ui.jsx";

export default function StyleDetails() {
  const { id } = useParams();
  const { user, toggleFavorite } = useAuth();
  const [style, setStyle] = useState(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () => api.get(`/hairstyles/${id}`).then(({ data }) => setStyle(data)).catch((e) => setError(errorMessage(e, "Style not found"))),
    [id]
  );
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="container-page py-10"><Alert>{error}</Alert></div>;
  if (!style) return <PageLoader />;
  const fav = user?.favorites?.includes(style.id);

  return (
    <div className="container-page py-10">
      <Link to="/styles" className="text-sm text-gray-600 hover:text-black">← All styles</Link>
      <div className="mt-4 grid gap-10 lg:grid-cols-2">
        <div className="space-y-6">
          <Photo src={style.image} alt={style.name} className="aspect-[4/5] w-full rounded-2xl" />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip">{style.category}</span>
              {style.suitableTextures.map((t) => <span key={t} className="chip bg-amber-50 text-amber-800">{t}</span>)}
            </div>
            <h1 className="mt-3 text-3xl font-bold">{style.name}</h1>
            <div className="mt-2 flex items-center gap-3 text-sm text-gray-600">
              {style.ratingCount > 0 ? <><Stars value={style.ratingAvg} /> {style.ratingAvg} ({style.ratingCount})</> : "No ratings yet"}
              <span>·</span>
              <span>{style.durationMinutes} min</span>
              <span>·</span>
              <span>{style.maintenance} upkeep</span>
              {style.priceCents > 0 && <><span>·</span><span className="font-semibold text-gray-900">from {money(style.priceCents)}</span></>}
            </div>
            <p className="mt-4 text-gray-700">{style.description}</p>
            {style.faceShapes.length > 0 && <p className="mt-2 text-sm text-gray-600">Suits face shapes: {style.faceShapes.join(", ")}</p>}
            <div className="mt-6 flex flex-wrap gap-2">
              <Link to={`/book?hairstyle=${style.id}`} className="btn-primary">Book this style</Link>
              {user && (
                <button className="btn-outline" onClick={() => toggleFavorite(style.id)}>{fav ? "♥ Saved" : "♡ Save"}</button>
              )}
            </div>
          </div>
          {style.stylists.length > 0 && (
            <div>
              <h2 className="text-lg font-semibold">Stylists for this look</h2>
              <div className="mt-3 flex flex-wrap gap-3">
                {style.stylists.map((s) => (
                  <Link key={s.id} to={`/stylists/${s.id}`} className="card flex items-center gap-3 p-3 pr-5 hover:shadow-md">
                    <Photo src={s.image} alt={s.name} className="h-12 w-12 rounded-full text-base" />
                    <div>
                      <p className="font-medium">{s.name}</p>
                      <p className="text-xs text-gray-500">{s.specialties.slice(0, 2).join(", ")}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="space-y-10">
          <TryOn hairstyle={style} />
          <Reviews target={{ hairstyle: style.id }} onChange={load} />
        </div>
      </div>
    </div>
  );
}
