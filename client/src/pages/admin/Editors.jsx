import { useEffect, useState } from "react";
import api, { errorMessage } from "../../lib/api.js";
import { CATEGORIES, FACE_SHAPES, TEXTURES, money } from "../../lib/format.js";
import { Alert, Photo } from "../../components/ui.jsx";
import ImageField from "./ImageField.jsx";

const toggle = (list, v) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

function Checks({ label, options, value, onChange, render = (o) => o, keyOf = (o) => o }) {
  return (
    <fieldset>
      <legend className="label">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const k = keyOf(o);
          const on = value.includes(k);
          return (
            <button type="button" key={k} onClick={() => onChange(toggle(value, k))}
              className={`rounded-full border px-3 py-1 text-xs ${on ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white"}`} aria-pressed={on}>
              {render(o)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/**
 * Generic list + edit form used for hairstyles, stylists and products.
 * `blank` is the empty record, `toForm`/`fromForm` convert between API and form shape.
 */
function CatalogEditor({ endpoint, blank, title, Fields, summary, toForm = (x) => x, fromForm = (x) => x }) {
  const [items, setItems] = useState([]);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = () => api.get(endpoint, { params: { all: true } }).then(({ data }) => setItems(data)).catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [endpoint]);

  const save = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      const body = fromForm(editing);
      delete body.id;
      if (editing.id) await api.put(`${endpoint}/${editing.id}`, body);
      else await api.post(endpoint, body);
      setEditing(null);
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const pick = (keys, obj) => Object.fromEntries(keys.map((k) => [k, obj[k]]));

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_420px]">
      <div className="card divide-y divide-gray-200">
        <div className="flex items-center justify-between p-4">
          <h2 className="font-semibold">{title} ({items.length})</h2>
          <button className="btn-primary" onClick={() => setEditing({ ...blank })}>Add</button>
        </div>
        {items.map((it) => (
          <button key={it.id} onClick={() => setEditing({ id: it.id, ...toForm(pick(Object.keys(blank), it)) })}
            className={`flex w-full items-center gap-3 p-3 text-left hover:bg-stone-50 ${it.active === false ? "opacity-50" : ""}`}>
            <Photo src={it.image} alt={it.name} className="h-12 w-12 rounded-lg text-sm" />
            <div className="flex-1">
              <p className="font-medium">{it.name} {it.active === false && <span className="text-xs text-gray-500">(hidden)</span>}</p>
              <p className="text-xs text-gray-500">{summary(it)}</p>
            </div>
          </button>
        ))}
      </div>
      {editing && (
        <form onSubmit={save} className="card h-fit space-y-4 p-5">
          <h3 className="font-semibold">{editing.id ? "Edit" : "New"} {title.toLowerCase().replace(/s$/, "")}</h3>
          {Fields({ value: editing, set: (patch) => setEditing((cur) => ({ ...cur, ...patch })) })}
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={editing.active} onChange={(e) => setEditing({ ...editing, active: e.target.checked })} /> Visible to customers
          </label>
          <Alert>{error}</Alert>
          <div className="flex gap-2">
            <button className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Save"}</button>
            <button type="button" className="btn-outline" onClick={() => setEditing(null)}>Close</button>
          </div>
        </form>
      )}
    </div>
  );
}

const Text = ({ label, value, onChange, ...rest }) => (
  <div>
    <label className="label">{label}</label>
    <input className="input" value={value ?? ""} onChange={(e) => onChange(e.target.value)} {...rest} />
  </div>
);
const Area = ({ label, value, onChange, hint }) => (
  <div>
    <label className="label">{label}</label>
    <textarea className="input" rows={3} value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    {hint && <p className="mt-1 text-xs text-gray-500">{hint}</p>}
  </div>
);

const dollars = (cents) => (cents ? (cents / 100).toFixed(2) : "");
const cents = (d) => Math.round(parseFloat(d || "0") * 100);

export function HairstylesAdmin() {
  const [stylists, setStylists] = useState([]);
  useEffect(() => {
    api.get("/stylists", { params: { all: true } }).then(({ data }) => setStylists(data)).catch(() => {});
  }, []);
  const Fields = ({ value: v, set }) => (
    <>
      <ImageField value={v.imageKey} onChange={(imageKey) => set({ imageKey })} />
      <Text label="Name" required value={v.name} onChange={(name) => set({ name })} />
      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="label">Category</label>
          <select className="input" value={v.category} onChange={(e) => set({ category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        </div>
        <Text label="Price ($)" type="number" step="0.01" min="0" value={v.price} onChange={(price) => set({ price })} />
        <Text label="Minutes" type="number" min="5" value={v.durationMinutes} onChange={(durationMinutes) => set({ durationMinutes })} />
      </div>
      <div>
        <label className="label">Daily upkeep</label>
        <select className="input" value={v.maintenance} onChange={(e) => set({ maintenance: e.target.value })}>
          {["Low", "Medium", "High"].map((m) => <option key={m}>{m}</option>)}
        </select>
        <p className="mt-1 text-xs text-gray-500">Low and Medium styles can be picked for customers' "Today's look".</p>
      </div>
      <Area label="Description" value={v.description} onChange={(description) => set({ description })} />
      <Area label="AI prompt" value={v.aiPrompt} onChange={(aiPrompt) => set({ aiPrompt })} hint='Short description the AI uses, e.g. "low taper fade with short twists on top". Leave empty to use the name.' />
      <Checks label="Suits hair textures" options={TEXTURES} value={v.suitableTextures} onChange={(suitableTextures) => set({ suitableTextures })} />
      <Checks label="Suits face shapes" options={FACE_SHAPES} value={v.faceShapes} onChange={(faceShapes) => set({ faceShapes })} />
      <Checks label="Stylists" options={stylists} keyOf={(s) => s.id} render={(s) => s.name} value={v.stylists} onChange={(st) => set({ stylists: st })} />
    </>
  );
  return (
    <CatalogEditor
      endpoint="/hairstyles"
      title="Hairstyles"
      blank={{ name: "", category: "Adults", description: "", aiPrompt: "", priceCents: 0, durationMinutes: 30, maintenance: "Medium", imageKey: null, suitableTextures: [], faceShapes: [], stylists: [], active: true }}
      toForm={(x) => ({ ...x, price: dollars(x.priceCents), stylists: (x.stylists || []).map(String) })}
      fromForm={({ price, ...x }) => ({ ...x, priceCents: cents(price), durationMinutes: Number(x.durationMinutes) || 30 })}
      summary={(h) => `${h.category} · ${money(h.priceCents)} · ${h.maintenance} upkeep · ${h.suitableTextures.join(", ") || "any texture"}`}
      Fields={Fields}
    />
  );
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export function StylistsAdmin() {
  const Fields = ({ value: v, set }) => (
    <>
      <ImageField value={v.imageKey} onChange={(imageKey) => set({ imageKey })} />
      <Text label="Name" required value={v.name} onChange={(name) => set({ name })} />
      <Area label="Bio" value={v.bio} onChange={(bio) => set({ bio })} />
      <Text label="Specialties (comma separated)" value={v.specialtiesText} onChange={(specialtiesText) => set({ specialtiesText })} />
      <Checks label="Working days" options={[0, 1, 2, 3, 4, 5, 6]} render={(d) => DAYS[d]} value={v.workingDays} onChange={(workingDays) => set({ workingDays })} />
      <div className="grid grid-cols-3 gap-2">
        <Text label="Start" type="time" value={v.workStart} onChange={(workStart) => set({ workStart })} />
        <Text label="End" type="time" value={v.workEnd} onChange={(workEnd) => set({ workEnd })} />
        <Text label="Slot (min)" type="number" min="15" step="5" value={v.slotMinutes} onChange={(slotMinutes) => set({ slotMinutes })} />
      </div>
    </>
  );
  return (
    <CatalogEditor
      endpoint="/stylists"
      title="Stylists"
      blank={{ name: "", bio: "", specialties: [], imageKey: null, workingDays: [1, 2, 3, 4, 5, 6], workStart: "09:00", workEnd: "18:00", slotMinutes: 30, active: true }}
      toForm={(x) => ({ ...x, specialtiesText: (x.specialties || []).join(", ") })}
      fromForm={({ specialtiesText, ...x }) => ({ ...x, slotMinutes: Number(x.slotMinutes) || 30, specialties: (specialtiesText || "").split(",").map((s) => s.trim()).filter(Boolean) })}
      summary={(s) => `${s.workingDays.map((d) => DAYS[d]).join(" ")} · ${s.workStart}-${s.workEnd}`}
      Fields={Fields}
    />
  );
}

export function ProductsAdmin() {
  const Fields = ({ value: v, set }) => (
    <>
      <ImageField value={v.imageKey} onChange={(imageKey) => set({ imageKey })} />
      <Text label="Name" required value={v.name} onChange={(name) => set({ name })} />
      <Area label="Description" value={v.description} onChange={(description) => set({ description })} />
      <div className="grid grid-cols-2 gap-2">
        <Text label="Price ($)" type="number" step="0.01" min="0.5" required value={v.price} onChange={(price) => set({ price })} />
        <Text label="Stock" type="number" min="0" value={v.stock} onChange={(stock) => set({ stock })} />
      </div>
    </>
  );
  return (
    <CatalogEditor
      endpoint="/products"
      title="Products"
      blank={{ name: "", description: "", priceCents: 0, stock: 0, imageKey: null, active: true }}
      toForm={(x) => ({ ...x, price: dollars(x.priceCents) })}
      fromForm={({ price, ...x }) => ({ ...x, priceCents: cents(price), stock: Number(x.stock) || 0 })}
      summary={(p) => `${money(p.priceCents)} · ${p.stock} in stock`}
      Fields={Fields}
    />
  );
}
