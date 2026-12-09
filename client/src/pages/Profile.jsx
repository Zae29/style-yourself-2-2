import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import api, { assetUrl, errorMessage } from "../lib/api.js";
import { FACE_SHAPES, TEXTURES, money, prettyDate, prettyTime } from "../lib/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Alert, EmptyState } from "../components/ui.jsx";

const badge = {
  pending: "bg-amber-100 text-amber-800",
  confirmed: "bg-green-100 text-green-800",
  completed: "bg-gray-200 text-gray-700",
  cancelled: "bg-red-100 text-red-700",
  paid: "bg-green-100 text-green-800",
  failed: "bg-red-100 text-red-700",
  approved: "bg-green-100 text-green-800",
  rejected: "bg-red-100 text-red-700",
};
const Badge = ({ s }) => <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${badge[s] || "bg-gray-100"}`}>{s}</span>;

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [params] = useSearchParams();
  const [form, setForm] = useState({ name: user.name, hairTexture: user.hairTexture, faceShape: user.faceShape || "" });
  const [msg, setMsg] = useState(params.get("booked") ? "Your appointment is booked." : "");
  const [error, setError] = useState("");
  const [appointments, setAppointments] = useState([]);
  const [orders, setOrders] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [posts, setPosts] = useState([]);

  const loadAppointments = () => api.get("/appointments/mine").then(({ data }) => setAppointments(data));
  useEffect(() => {
    loadAppointments().catch(() => {});
    api.get("/checkout/orders/mine").then(({ data }) => setOrders(data)).catch(() => {});
    api.get("/ai/jobs").then(({ data }) => setPreviews(data)).catch(() => {});
    api.get("/gallery/mine").then(({ data }) => setPosts(data)).catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setError("");
    try {
      await updateProfile({ ...form, faceShape: form.faceShape || null });
      setMsg("Profile saved.");
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const cancel = async (id) => {
    if (!window.confirm("Cancel this appointment?")) return;
    try {
      await api.patch(`/appointments/${id}/cancel`);
      await loadAppointments();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  const upcoming = (a) => a.status !== "cancelled" && a.status !== "completed";

  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">Hi, {user.name.split(" ")[0]}</h1>
      <div className="mt-4 space-y-2">
        <Alert tone="success">{msg}</Alert>
        <Alert>{error}</Alert>
      </div>
      <div className="mt-8 grid gap-8 lg:grid-cols-[340px_1fr]">
        <form onSubmit={save} className="card h-fit space-y-4 p-6">
          <h2 className="text-lg font-semibold">Hair profile</h2>
          <div>
            <label className="label" htmlFor="pname">Name</label>
            <input id="pname" className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="label" htmlFor="ptex">Hair texture</label>
            <select id="ptex" className="input" value={form.hairTexture} onChange={(e) => setForm({ ...form, hairTexture: e.target.value })}>
              {TEXTURES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <p className="mt-1 text-xs text-gray-500">Used for every preview and recommendation.</p>
          </div>
          <div>
            <label className="label" htmlFor="pface">Face shape</label>
            <select id="pface" className="input" value={form.faceShape} onChange={(e) => setForm({ ...form, faceShape: e.target.value })}>
              <option value="">Not sure</option>
              {FACE_SHAPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <button className="btn-primary w-full">Save</button>
          <Link to="/for-you" className="block text-center text-sm underline">See styles picked for you</Link>
        </form>

        <div className="space-y-10">
          <section>
            <h2 className="mb-3 text-lg font-semibold">Appointments</h2>
            {appointments.length === 0 ? (
              <EmptyState>No appointments yet. <Link to="/book" className="underline">Book one</Link></EmptyState>
            ) : (
              <div className="card divide-y divide-gray-200">
                {appointments.map((a) => (
                  <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-medium">{prettyDate(a.date)} at {prettyTime(a.time)}</p>
                      <p className="text-sm text-gray-600">{a.hairstyle?.name || "Consultation"} with {a.stylist?.name}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge s={a.status} />
                      {upcoming(a) && <button className="text-sm text-red-600 underline" onClick={() => cancel(a.id)}>Cancel</button>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold">My previews</h2>
            {previews.length === 0 ? (
              <EmptyState>No previews yet. <Link to="/styles" className="underline">Try a style</Link></EmptyState>
            ) : (
              <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 md:grid-cols-6">
                {previews.map((p) => (
                  <a key={p.id} href={assetUrl(p.results[0]?.url)} target="_blank" rel="noreferrer" className="block">
                    <img src={assetUrl(p.results[0]?.url)} alt={p.hairstyle?.name} className="aspect-square w-full rounded-lg object-cover" />
                    <p className="mt-1 truncate text-xs text-gray-600">{p.hairstyle?.name}{p.lookLabel ? ` + ${p.lookLabel}` : ""}{p.type === "angles" ? " · 360°" : ""}</p>
                  </a>
                ))}
              </div>
            )}
          </section>

          {posts.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Shared to gallery</h2>
              <div className="card divide-y divide-gray-200">
                {posts.map((p) => (
                  <div key={p.id} className="flex items-center gap-3 p-3">
                    <img src={assetUrl(p.image)} alt="" className="h-12 w-12 rounded object-cover" />
                    <span className="flex-1 text-sm">{p.caption}</span>
                    <Badge s={p.status} />
                  </div>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="mb-3 text-lg font-semibold">Orders</h2>
            {orders.length === 0 ? (
              <EmptyState>No orders yet.</EmptyState>
            ) : (
              <div className="card divide-y divide-gray-200">
                {orders.map((o) => (
                  <div key={o._id} className="flex items-center justify-between p-4 text-sm">
                    <div>
                      <p className="font-medium">{new Date(o.createdAt).toLocaleDateString()}</p>
                      <p className="text-gray-600">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
                    </div>
                    <div className="flex items-center gap-3"><span>{money(o.amountTotal)}</span><Badge s={o.status} /></div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
