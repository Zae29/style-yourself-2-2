import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api.js";
import { todayLocalISO } from "../lib/format.js";
import { Photo } from "./ui.jsx";

/** The customer's everyday look for today: a matched, easy-upkeep cut plus eyewear and outfit. */
export default function TodayLook() {
  const [data, setData] = useState(null);
  useEffect(() => {
    api.get("/discover/today", { params: { date: todayLocalISO() } }).then(({ data }) => setData(data)).catch(() => setData({ look: null }));
  }, []);
  if (!data?.look) return null;
  const { hairstyle: h, eyewear, outfit, notes } = data.look;
  const q = new URLSearchParams();
  if (eyewear) q.set("eyewear", eyewear.id);
  if (outfit) q.set("outfit", outfit.id);
  const day = new Date(`${data.date}T12:00:00`).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });

  return (
    <section className="card overflow-hidden md:grid md:grid-cols-[260px_1fr]">
      <Photo src={h.image} alt={h.name} className="aspect-[4/5] w-full md:h-full" />
      <div className="flex flex-col p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-brand">Today's look · {day}</p>
        <h2 className="mt-2 text-2xl font-bold">{h.name}</h2>
        <p className="mt-1 text-sm text-gray-600">{h.match}% match · {h.maintenance} upkeep</p>
        <div className="mt-4 flex flex-wrap gap-2">
          {eyewear ? <span className="chip bg-amber-50 text-amber-900">{eyewear.group === "Shades" ? "Shades" : "Glasses"}: {eyewear.label}</span> : <span className="chip">No eyewear</span>}
          {outfit && <span className="chip bg-amber-50 text-amber-900">Outfit: {outfit.label}</span>}
        </div>
        <ul className="mt-4 space-y-1 text-sm text-gray-700">
          {[...h.reasons.slice(0, 1), ...notes].map((n) => <li key={n}>✓ {n}</li>)}
        </ul>
        <div className="mt-auto flex flex-wrap gap-2 pt-6">
          <Link to={`/styles/${h.id}?${q}`} className="btn-accent">Try today's look</Link>
          <Link to={`/book?hairstyle=${h.id}`} className="btn-outline">Book it</Link>
        </div>
        <p className="mt-3 text-xs text-gray-500">A new pick every day from your top matches. Swipe more in Discover to sharpen it.</p>
      </div>
    </section>
  );
}
