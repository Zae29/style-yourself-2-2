import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import { CATEGORIES, TEXTURES } from "../lib/format.js";
import StyleCard from "../components/StyleCard.jsx";
import { Alert, EmptyState, PageLoader, PageTitle } from "../components/ui.jsx";

export default function Styles() {
  const [params, setParams] = useSearchParams();
  const [styles, setStyles] = useState(null);
  const [error, setError] = useState("");
  const category = params.get("category") || "";
  const texture = params.get("texture") || "";
  const [q, setQ] = useState(params.get("q") || "");

  useEffect(() => {
    setStyles(null);
    api
      .get("/hairstyles", { params: { category: category || undefined, texture: texture || undefined, q: params.get("q") || undefined } })
      .then(({ data }) => setStyles(data))
      .catch((e) => setError(errorMessage(e)));
  }, [category, texture, params]);

  const set = (key, value) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    setParams(next);
  };

  return (
    <div className="container-page py-10">
      <PageTitle title="Hairstyles" subtitle="Pick a style to preview it on your photo or book it." />
      <div className="mb-6 flex flex-wrap gap-2">
        <button className={category ? "btn-outline" : "btn-primary"} onClick={() => set("category", "")}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c} className={category === c ? "btn-primary" : "btn-outline"} onClick={() => set("category", c)}>{c}</button>
        ))}
      </div>
      <div className="mb-8 grid gap-3 sm:grid-cols-[1fr_200px]">
        <form onSubmit={(e) => { e.preventDefault(); set("q", q.trim()); }}>
          <input className="input" placeholder="Search styles" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search styles" />
        </form>
        <select className="input" value={texture} onChange={(e) => set("texture", e.target.value)} aria-label="Hair texture">
          <option value="">Any texture</option>
          {TEXTURES.map((t) => <option key={t}>{t}</option>)}
        </select>
      </div>
      <Alert>{error}</Alert>
      {!styles && !error && <PageLoader />}
      {styles?.length === 0 && <EmptyState>No styles match those filters.</EmptyState>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {styles?.map((s) => <StyleCard key={s.id} style={s} />)}
      </div>
    </div>
  );
}
