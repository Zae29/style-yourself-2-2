import { useCallback, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import StyleCard from "../components/StyleCard.jsx";
import Reviews from "../components/Reviews.jsx";
import { Alert, PageLoader, Photo, Stars } from "../components/ui.jsx";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function StylistProfile() {
  const { id } = useParams();
  const [s, setS] = useState(null);
  const [error, setError] = useState("");
  const load = useCallback(() => api.get(`/stylists/${id}`).then(({ data }) => setS(data)).catch((e) => setError(errorMessage(e))), [id]);
  useEffect(() => {
    load();
  }, [load]);

  if (error) return <div className="container-page py-10"><Alert>{error}</Alert></div>;
  if (!s) return <PageLoader />;

  return (
    <div className="container-page py-10">
      <Link to="/stylists" className="text-sm text-gray-600 hover:text-black">← All stylists</Link>
      <div className="mt-4 grid gap-8 md:grid-cols-[280px_1fr]">
        <Photo src={s.image} alt={s.name} className="aspect-square w-full rounded-2xl" />
        <div>
          <h1 className="text-3xl font-bold">{s.name}</h1>
          <div className="mt-1 text-sm text-gray-600">
            {s.ratingCount > 0 ? <><Stars value={s.ratingAvg} /> {s.ratingAvg} ({s.ratingCount} reviews)</> : "No ratings yet"}
          </div>
          <p className="mt-4 whitespace-pre-line text-gray-700">{s.bio}</p>
          <div className="mt-4 flex flex-wrap gap-2">{s.specialties.map((x) => <span key={x} className="chip">{x}</span>)}</div>
          <p className="mt-4 text-sm text-gray-600">
            Works {s.workingDays.slice().sort().map((d) => DAYS[d]).join(", ")} · {s.workStart}–{s.workEnd}
          </p>
          <Link to={`/book?stylist=${s.id}`} className="btn-primary mt-6">Book with {s.name.split(" ")[0]}</Link>
        </div>
      </div>
      {s.hairstyles.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-4 text-xl font-semibold">Styles {s.name.split(" ")[0]} offers</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">{s.hairstyles.map((h) => <StyleCard key={h.id} style={h} />)}</div>
        </section>
      )}
      <div className="mt-12 max-w-2xl">
        <Reviews target={{ stylist: s.id }} onChange={load} />
      </div>
    </div>
  );
}
