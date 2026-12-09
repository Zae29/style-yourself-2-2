/** Choose glasses, sunglasses and an outfit to add to a hairstyle preview. */
function Chip({ on, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${on ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white hover:border-gray-900"}`}
    >
      {children}
    </button>
  );
}

export default function LookPicker({ options, category, eyewear, outfit, onChange, onApply, busy, disabled }) {
  if (!options) return null;
  const groups = ["Glasses", "Shades"];
  const outfits = options.outfits.filter((o) => o.kids === (category === "Kids"));
  const nothing = !eyewear && !outfit;

  return (
    <div className="rounded-xl border border-gray-200 bg-stone-50 p-4">
      <h4 className="font-semibold">Complete the look</h4>
      <p className="text-xs text-gray-600">Add glasses, shades or an outfit to this preview. Outfits look best on photos that show your shoulders.</p>

      <div className="mt-4 space-y-3">
        <div>
          <span className="label">Eyewear</span>
          <div className="flex flex-wrap gap-2">
            <Chip on={!eyewear} onClick={() => onChange({ eyewear: null })}>None</Chip>
          </div>
          {groups.map((g) => (
            <div key={g} className="mt-2">
              <p className="mb-1 text-xs font-medium uppercase tracking-wide text-gray-500">{g}</p>
              <div className="flex flex-wrap gap-2">
                {options.eyewear.filter((e) => e.group === g).map((e) => (
                  <Chip key={e.id} on={eyewear === e.id} onClick={() => onChange({ eyewear: e.id })}>{e.label}</Chip>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div>
          <span className="label">Outfit</span>
          <div className="flex flex-wrap gap-2">
            <Chip on={!outfit} onClick={() => onChange({ outfit: null })}>Keep my outfit</Chip>
            {outfits.map((o) => (
              <Chip key={o.id} on={outfit === o.id} onClick={() => onChange({ outfit: o.id })}>{o.label}</Chip>
            ))}
          </div>
        </div>
      </div>

      <button className="btn-accent mt-4 w-full" disabled={nothing || busy || disabled} onClick={onApply}>
        {busy ? "Working..." : nothing ? "Pick eyewear or an outfit" : "Try this look"}
      </button>
    </div>
  );
}
