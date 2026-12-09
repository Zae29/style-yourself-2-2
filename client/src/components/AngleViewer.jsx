import { useEffect, useRef, useState } from "react";
import { assetUrl } from "../lib/api.js";

/**
 * Drag, swipe, use the arrow keys or press play to turn around the head.
 * `views` is [{ url, label }] in order front, left, back, right.
 */
export default function AngleViewer({ views }) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const drag = useRef(null);
  const n = views.length;
  const go = (d) => setIndex((i) => (i + d + n) % n);

  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % n), 900);
    return () => clearInterval(t);
  }, [playing, n]);

  const onDown = (e) => {
    drag.current = e.clientX;
    setPlaying(false);
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (drag.current === null) return;
    const dx = e.clientX - drag.current;
    if (Math.abs(dx) > 60) {
      go(dx < 0 ? 1 : -1);
      drag.current = e.clientX;
    }
  };
  const onUp = () => (drag.current = null);

  return (
    <div>
      <div
        className="relative cursor-grab touch-pan-y select-none overflow-hidden rounded-2xl bg-gray-100 active:cursor-grabbing"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight") go(1);
          if (e.key === "ArrowLeft") go(-1);
        }}
        aria-label="360 degree view. Drag or use arrow keys to rotate."
      >
        {views.map((v, i) => (
          <img
            key={v.url + i}
            src={assetUrl(v.url)}
            alt={`${v.label} view`}
            draggable={false}
            className={`aspect-square w-full object-cover transition-opacity duration-300 ${i === index ? "opacity-100" : "absolute inset-0 opacity-0"}`}
          />
        ))}
        <span className="absolute left-3 top-3 rounded-full bg-black/70 px-3 py-1 text-xs font-medium text-white">{views[index]?.label}</span>
      </div>
      <div className="mt-3 flex items-center justify-between gap-2">
        <button className="btn-outline px-3" onClick={() => go(-1)} aria-label="Previous angle">←</button>
        <div className="flex gap-1.5">
          {views.map((v, i) => (
            <button key={i} onClick={() => setIndex(i)} className={`h-2.5 w-2.5 rounded-full ${i === index ? "bg-gray-900" : "bg-gray-300"}`} aria-label={v.label} />
          ))}
        </div>
        <button className="btn-outline px-3" onClick={() => setPlaying((p) => !p)}>{playing ? "Pause" : "Play"}</button>
        <button className="btn-outline px-3" onClick={() => go(1)} aria-label="Next angle">→</button>
      </div>
    </div>
  );
}
