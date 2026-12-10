import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../lib/api.js";
import HeroBanner from "../components/HeroBanner.jsx";
import StyleCard from "../components/StyleCard.jsx";

const steps = [
  ["Swipe to find your style", "Like or pass on cuts. Your matches and daily look get sharper with every swipe."],
  ["Preview it on you", "Upload a selfie and see the cut with your hair texture, glasses and outfit, then turn it in 360°."],
  ["Book and show up", "Pick a stylist and a time. Bring your preview to the chair."],
];

export default function Home() {
  const [styles, setStyles] = useState([]);
  useEffect(() => {
    api.get("/hairstyles").then(({ data }) => setStyles(data.slice(0, 4))).catch(() => {});
  }, []);

  return (
    <>
      <HeroBanner />
      <section className="container-page py-16">
        <div className="grid gap-6 sm:grid-cols-3">
          {steps.map(([t, d], i) => (
            <div key={t} className="card p-6">
              <span className="text-sm font-bold text-brand">0{i + 1}</span>
              <h3 className="mt-2 text-lg font-semibold">{t}</h3>
              <p className="mt-1 text-sm text-gray-600">{d}</p>
            </div>
          ))}
        </div>
      </section>
      {styles.length > 0 && (
        <section className="container-page">
          <div className="mb-6 flex items-end justify-between">
            <h2 className="text-2xl font-bold">Popular styles</h2>
            <Link to="/styles" className="text-sm font-semibold underline">See all</Link>
          </div>
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {styles.map((s) => <StyleCard key={s.id} style={s} />)}
          </div>
        </section>
      )}
    </>
  );
}
