import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import api, { errorMessage } from "../lib/api.js";
import { money, prettyDate, prettyTime, todayLocalISO } from "../lib/format.js";
import { Alert, PageTitle, Spinner } from "../components/ui.jsx";

export default function Booking() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [stylists, setStylists] = useState([]);
  const [styles, setStyles] = useState([]);
  const [stylist, setStylist] = useState(params.get("stylist") || "");
  const [hairstyle, setHairstyle] = useState(params.get("hairstyle") || "");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [notes, setNotes] = useState("");
  const [slots, setSlots] = useState(null);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    Promise.all([api.get("/stylists"), api.get("/hairstyles")])
      .then(([a, b]) => {
        setStylists(a.data);
        setStyles(b.data);
      })
      .catch((e) => setError(errorMessage(e)));
  }, []);

  // When a style is chosen first, suggest one of its stylists.
  const selectedStyle = styles.find((s) => s.id === hairstyle);
  useEffect(() => {
    if (!stylist && selectedStyle?.stylists?.length) setStylist(String(selectedStyle.stylists[0]));
  }, [selectedStyle, stylist]);

  const stylistOptions = useMemo(() => {
    if (!selectedStyle?.stylists?.length) return stylists;
    const allowed = new Set(selectedStyle.stylists.map(String));
    return stylists.filter((s) => allowed.has(s.id));
  }, [stylists, selectedStyle]);

  useEffect(() => {
    setTime("");
    if (!stylist || !date) return setSlots(null);
    setLoadingSlots(true);
    api
      .get(`/stylists/${stylist}/availability`, { params: { date } })
      .then(({ data }) => setSlots(data.slots))
      .catch((e) => setError(errorMessage(e)))
      .finally(() => setLoadingSlots(false));
  }, [stylist, date]);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setSaving(true);
    try {
      await api.post("/appointments", { stylist, hairstyle: hairstyle || null, date, time, notes });
      navigate("/profile?booked=1");
    } catch (err) {
      setError(errorMessage(err));
      api.get(`/stylists/${stylist}/availability`, { params: { date } }).then(({ data }) => setSlots(data.slots)).catch(() => {});
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="container-page max-w-2xl py-10">
      <PageTitle title="Book an appointment" subtitle="Pick a style, a stylist and an open time." />
      <form onSubmit={submit} className="card space-y-5 p-6">
        <div>
          <label className="label" htmlFor="style">Style (optional)</label>
          <select id="style" className="input" value={hairstyle} onChange={(e) => setHairstyle(e.target.value)}>
            <option value="">I will decide with my stylist</option>
            {styles.map((s) => <option key={s.id} value={s.id}>{s.name}{s.priceCents ? ` · from ${money(s.priceCents)}` : ""}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="stylist">Stylist</label>
          <select id="stylist" className="input" value={stylist} onChange={(e) => setStylist(e.target.value)} required>
            <option value="">Choose a stylist</option>
            {stylistOptions.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="date">Date</label>
          <input id="date" type="date" className="input" min={todayLocalISO()} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        {loadingSlots && <div className="flex items-center gap-2 text-sm text-gray-500"><Spinner className="h-4 w-4" /> Checking availability</div>}
        {slots && !loadingSlots && (
          <div>
            <span className="label">Time on {prettyDate(date)}</span>
            {slots.length === 0 ? (
              <p className="text-sm text-gray-600">This stylist does not work that day. Try another date.</p>
            ) : (
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                {slots.map((s) => (
                  <button type="button" key={s.time} disabled={!s.available} onClick={() => setTime(s.time)}
                    className={`rounded-lg border px-2 py-2 text-sm ${time === s.time ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white hover:border-gray-900"} disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400 disabled:line-through`}>
                    {prettyTime(s.time)}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
        <div>
          <label className="label" htmlFor="notes">Notes for your stylist</label>
          <textarea id="notes" className="input" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Length you want to keep, allergies, anything else" />
        </div>
        <Alert>{error}</Alert>
        <button className="btn-primary w-full" disabled={!stylist || !date || !time || saving}>{saving ? "Booking..." : "Confirm booking"}</button>
        <p className="text-center text-xs text-gray-500">Payment is taken at the salon. You can cancel from <Link to="/profile" className="underline">your profile</Link>.</p>
      </form>
    </div>
  );
}
