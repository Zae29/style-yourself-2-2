import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import { money } from "../lib/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Alert, Photo, Spinner } from "../components/ui.jsx";

const THRESHOLD = 110; // pixels of drag that count as a decision

function Stamp({ text, tone, opacity, className }) {
  return (
    <span
      className={`pointer-events-none absolute rounded-lg border-4 px-3 py-1 text-2xl font-black uppercase tracking-widest ${tone} ${className}`}
      style={{ opacity }}
    >
      {text}
    </span>
  );
}

function MatchBadge({ value }) {
  const tone = value >= 75 ? "bg-green-600" : value >= 50 ? "bg-brand" : "bg-gray-700";
  return <span className={`rounded-full px-2.5 py-1 text-xs font-bold text-white ${tone}`}>{value}% match</span>;
}

export default function Discover() {
  const { setUser } = useAuth();
  const [cards, setCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [remaining, setRemaining] = useState(null);
  const [drag, setDrag] = useState({ x: 0, y: 0, active: false });
  const [leaving, setLeaving] = useState(null); // { x, y } while the top card flies off
  const [history, setHistory] = useState([]);
  const [likes, setLikes] = useState(0);
  const [error, setError] = useState("");
  const start = useRef(null);
  const busy = useRef(false);

  const loadMore = useCallback(async (exclude = []) => {
    try {
      const { data } = await api.get("/discover/deck", { params: { limit: 12 } });
      setRemaining(data.remaining);
      setCards((cur) => {
        const have = new Set([...cur.map((c) => c.id), ...exclude]);
        return [...cur, ...data.cards.filter((c) => !have.has(c.id))];
      });
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMore();
    api.get("/discover/likes").then(({ data }) => setLikes(data.length)).catch(() => {});
  }, [loadMore]);

  const top = cards[0];

  const decide = useCallback(
    async (action) => {
      if (!top || busy.current) return;
      busy.current = true;
      const w = typeof window !== "undefined" ? window.innerWidth : 800;
      setLeaving(action === "save" ? { x: 0, y: -900 } : { x: action === "like" ? w : -w, y: drag.y });
      setDrag({ x: 0, y: 0, active: false });
      setError("");
      try {
        const { data } = await api.post("/discover/swipe", { hairstyleId: top.id, action });
        setLikes(data.likes);
        if (action === "save") setUser?.(data.user);
      } catch (e) {
        setError(errorMessage(e));
      }
      setTimeout(() => {
        setHistory((h) => [...h.slice(-19), { card: top, action }]);
        setCards((cur) => {
          const next = cur.slice(1);
          if (next.length < 4) loadMore([top.id]);
          return next;
        });
        setLeaving(null);
        busy.current = false;
      }, 260);
    },
    [top, drag.y, loadMore, setUser]
  );

  const undo = useCallback(async () => {
    const last = history[history.length - 1];
    if (!last || busy.current) return;
    try {
      const { data } = await api.delete(`/discover/swipe/${last.card.id}`, { params: last.action === "save" ? { unsave: 1 } : {} });
      if (last.action === "save") setUser?.(data.user);
      setHistory((h) => h.slice(0, -1));
      setCards((cur) => [last.card, ...cur.filter((c) => c.id !== last.card.id)]);
      if (last.action !== "pass") setLikes((n) => Math.max(0, n - 1));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [history, setUser]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.target.closest?.("input, textarea, select")) return;
      if (e.key === "ArrowRight") decide("like");
      else if (e.key === "ArrowLeft") decide("pass");
      else if (e.key === "ArrowUp") {
        e.preventDefault();
        decide("save");
      } else if (e.key === "Backspace" || (e.key === "z" && (e.ctrlKey || e.metaKey))) undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [decide, undo]);

  const onDown = (e) => {
    if (busy.current || e.target.closest("a, button")) return;
    start.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setDrag({ x: 0, y: 0, active: true });
  };
  const onMove = (e) => {
    if (!start.current) return;
    setDrag({ x: e.clientX - start.current.x, y: e.clientY - start.current.y, active: true });
  };
  const onUp = () => {
    if (!start.current) return;
    start.current = null;
    if (drag.x > THRESHOLD) decide("like");
    else if (drag.x < -THRESHOLD) decide("pass");
    else if (drag.y < -THRESHOLD) decide("save");
    else setDrag({ x: 0, y: 0, active: false });
  };

  const pos = leaving || drag;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const likeO = leaving ? (leaving.x > 0 ? 1 : 0) : clamp(drag.x / THRESHOLD);
  const passO = leaving ? (leaving.x < 0 ? 1 : 0) : clamp(-drag.x / THRESHOLD);
  const saveO = leaving ? (leaving.y < -100 && leaving.x === 0 ? 1 : 0) : clamp(-drag.y / THRESHOLD) * (Math.abs(drag.x) < THRESHOLD / 2 ? 1 : 0);

  return (
    <div className="container-page max-w-lg py-8">
      <div className="mb-4 flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">Discover</h1>
          <p className="text-sm text-gray-600">Swipe right on styles you'd wear. We learn your taste as you go.</p>
        </div>
        <Link to="/for-you" className="whitespace-nowrap text-sm font-semibold underline">Likes ({likes})</Link>
      </div>

      <Alert>{error}</Alert>

      <div className="relative mt-4 h-[560px] select-none">
        {loading && (
          <div className="flex h-full items-center justify-center text-gray-500"><Spinner className="h-8 w-8" /></div>
        )}
        {!loading && !top && (
          <div className="card flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
            <h2 className="text-xl font-semibold">You've seen every style</h2>
            <p className="text-sm text-gray-600">Check your matches, or start over to swipe again. New styles show up here as the salon adds them.</p>
            <div className="mt-2 flex gap-2">
              <Link to="/for-you" className="btn-primary">See my matches</Link>
              <button className="btn-outline" onClick={async () => { await api.post("/discover/reset"); setHistory([]); setLikes(0); setLoading(true); loadMore(); }}>Start over</button>
            </div>
          </div>
        )}
        {cards.slice(0, 3).reverse().map((c) => {
          const depth = cards.indexOf(c);
          const isTop = depth === 0;
          const style = isTop
            ? {
                transform: `translate(${pos.x}px, ${pos.y}px) rotate(${pos.x / 18}deg)`,
                transition: drag.active ? "none" : "transform 260ms ease-out",
                touchAction: "none",
              }
            : { transform: `translateY(${depth * 12}px) scale(${1 - depth * 0.04})`, transition: "transform 260ms ease-out" };
          return (
            <div
              key={c.id}
              className={`card absolute inset-0 overflow-hidden ${isTop ? "cursor-grab active:cursor-grabbing" : ""}`}
              style={style}
              onPointerDown={isTop ? onDown : undefined}
              onPointerMove={isTop ? onMove : undefined}
              onPointerUp={isTop ? onUp : undefined}
              onPointerCancel={isTop ? onUp : undefined}
              aria-hidden={!isTop}
              data-testid={isTop ? "top-card" : undefined}
            >
              <Photo src={c.image} alt={c.name} className="pointer-events-none h-[380px] w-full" />
              {isTop && (
                <>
                  <Stamp text="Like" tone="border-green-500 text-green-500" opacity={likeO} className="left-5 top-6 -rotate-12" />
                  <Stamp text="Pass" tone="border-red-500 text-red-500" opacity={passO} className="right-5 top-6 rotate-12" />
                  <Stamp text="Save" tone="border-amber-500 text-amber-500" opacity={saveO} className="left-1/2 top-40 -translate-x-1/2" />
                </>
              )}
              <div className="absolute left-3 top-3"><MatchBadge value={c.match} /></div>
              <div className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-xl font-bold">{c.name}</h2>
                  <Link to={`/styles/${c.id}`} className="text-sm underline">Details</Link>
                </div>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  <span className="chip">{c.category}</span>
                  <span className="chip">{c.maintenance} upkeep</span>
                  {c.priceCents > 0 && <span className="chip">from {money(c.priceCents)}</span>}
                </div>
                <ul className="mt-2 space-y-0.5 text-sm text-gray-600">
                  {c.reasons.slice(0, 2).map((r) => <li key={r}>✓ {r}</li>)}
                </ul>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex items-center justify-center gap-4">
        <button className="h-12 w-12 rounded-full border border-gray-300 bg-white text-lg shadow-sm disabled:opacity-40" onClick={undo} disabled={!history.length} aria-label="Undo last swipe" title="Undo (Backspace)">↺</button>
        <button className="h-16 w-16 rounded-full border-2 border-red-200 bg-white text-2xl text-red-500 shadow" onClick={() => decide("pass")} disabled={!top} aria-label="Pass" title="Pass (←)">✕</button>
        <button className="h-14 w-14 rounded-full border-2 border-amber-200 bg-white text-xl text-amber-500 shadow" onClick={() => decide("save")} disabled={!top} aria-label="Save" title="Save (↑)">★</button>
        <button className="h-16 w-16 rounded-full border-2 border-green-200 bg-white text-2xl text-green-600 shadow" onClick={() => decide("like")} disabled={!top} aria-label="Like" title="Like (→)">♥</button>
      </div>
      <p className="mt-3 text-center text-xs text-gray-500">
        Drag or use the arrow keys: → like, ← pass, ↑ save. {remaining != null && `${remaining} styles left to see.`}
      </p>
    </div>
  );
}
