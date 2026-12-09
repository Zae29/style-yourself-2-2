import { useEffect, useState } from "react";
import api, { assetUrl, errorMessage } from "../../lib/api.js";
import { money, prettyDate, prettyTime, todayLocalISO } from "../../lib/format.js";
import { Alert, EmptyState } from "../../components/ui.jsx";
import { HairstylesAdmin, ProductsAdmin, StylistsAdmin } from "./Editors.jsx";

const TABS = ["Overview", "Appointments", "Hairstyles", "Stylists", "Products", "Gallery", "Orders"];

function Overview() {
  const [s, setS] = useState(null);
  const [ai, setAi] = useState(null);
  useEffect(() => {
    api.get("/admin/stats").then(({ data }) => setS(data)).catch(() => {});
    api.get("/ai/status").then(({ data }) => setAi(data)).catch(() => {});
  }, []);
  if (!s) return null;
  const tiles = [
    ["Customers", s.users],
    ["Upcoming appointments", s.upcomingAppointments],
    ["Awaiting confirmation", s.pendingAppointments],
    ["Shop revenue", money(s.revenueCents)],
    ["Paid orders", s.paidOrders],
    ["Gallery posts to review", s.pendingGalleryPosts],
    ["AI previews made", s.aiJobsDone],
    ["Avg. AI time", s.aiAvgSeconds != null ? `${s.aiAvgSeconds}s` : "–"],
  ];
  return (
    <div className="space-y-6">
      {ai && !ai.replicate && !ai.stability && (
        <Alert tone="info">{ai.demo ? "AI demo mode is on. Add REPLICATE_API_TOKEN or STABILITY_API_KEY on the server for real previews." : "No AI provider key is set on the server, so try-on is turned off."}</Alert>
      )}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {tiles.map(([k, v]) => (
          <div key={k} className="card p-4">
            <p className="text-sm text-gray-500">{k}</p>
            <p className="mt-1 text-2xl font-bold">{v}</p>
          </div>
        ))}
      </div>
      {s.aiJobsFailed > 0 && <p className="text-sm text-gray-600">{s.aiJobsFailed} AI jobs have failed. Check the server logs for provider errors.</p>}
    </div>
  );
}

function Appointments() {
  const [list, setList] = useState([]);
  const [showPast, setShowPast] = useState(false);
  const [error, setError] = useState("");
  const load = () => api.get("/appointments", { params: showPast ? {} : { from: todayLocalISO() } }).then(({ data }) => setList(data)).catch((e) => setError(errorMessage(e)));
  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showPast]);
  const setStatus = async (id, status) => {
    setError("");
    try {
      await api.patch(`/appointments/${id}/status`, { status });
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  };
  return (
    <div className="space-y-4">
      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={showPast} onChange={(e) => setShowPast(e.target.checked)} /> Include past appointments</label>
      <Alert>{error}</Alert>
      {list.length === 0 ? <EmptyState>No appointments.</EmptyState> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-stone-50 text-left text-gray-600"><tr><th className="p-3">When</th><th className="p-3">Customer</th><th className="p-3">Stylist</th><th className="p-3">Style</th><th className="p-3">Status</th></tr></thead>
            <tbody className="divide-y divide-gray-200">
              {list.map((a) => (
                <tr key={a.id}>
                  <td className="p-3 whitespace-nowrap">{prettyDate(a.date)}<br />{prettyTime(a.time)}</td>
                  <td className="p-3">{a.user?.name}<br /><span className="text-xs text-gray-500">{a.user?.email}</span>{a.notes && <p className="mt-1 text-xs italic text-gray-600">“{a.notes}”</p>}</td>
                  <td className="p-3">{a.stylist?.name}</td>
                  <td className="p-3">{a.hairstyle?.name || "–"}</td>
                  <td className="p-3">
                    <select className="input py-1" value={a.status} onChange={(e) => setStatus(a.id, e.target.value)} aria-label="Status">
                      {["pending", "confirmed", "completed", "cancelled"].map((s) => <option key={s}>{s}</option>)}
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Gallery() {
  const [list, setList] = useState([]);
  const load = () => api.get("/gallery/moderation").then(({ data }) => setList(data)).catch(() => {});
  useEffect(() => {
    load();
  }, []);
  const decide = async (id, status) => {
    await api.patch(`/gallery/${id}/status`, { status });
    load();
  };
  if (list.length === 0) return <EmptyState>No posts waiting for review.</EmptyState>;
  return (
    <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
      {list.map((p) => (
        <div key={p.id} className="card overflow-hidden">
          <img src={assetUrl(p.image)} alt="" className="aspect-square w-full object-cover" />
          <div className="space-y-2 p-3 text-sm">
            <p>{p.caption}</p>
            <p className="text-xs text-gray-500">by {p.userName}</p>
            <div className="flex gap-2">
              <button className="btn-primary px-3 py-1" onClick={() => decide(p.id, "approved")}>Approve</button>
              <button className="btn-outline px-3 py-1" onClick={() => decide(p.id, "rejected")}>Reject</button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function Orders() {
  const [list, setList] = useState([]);
  useEffect(() => {
    api.get("/checkout/orders").then(({ data }) => setList(data)).catch(() => {});
  }, []);
  if (list.length === 0) return <EmptyState>No orders yet.</EmptyState>;
  return (
    <div className="card divide-y divide-gray-200 text-sm">
      {list.map((o) => (
        <div key={o._id} className="flex flex-wrap items-center justify-between gap-2 p-3">
          <div>
            <p className="font-medium">{o.user?.name} <span className="text-gray-500">{o.user?.email}</span></p>
            <p className="text-gray-600">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(", ")}</p>
          </div>
          <div className="text-right">
            <p>{money(o.amountTotal)} · <span className="capitalize">{o.status}</span></p>
            <p className="text-xs text-gray-500">{new Date(o.createdAt).toLocaleString()}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AdminDashboard() {
  const [tab, setTab] = useState("Overview");
  const panels = { Overview, Appointments, Hairstyles: HairstylesAdmin, Stylists: StylistsAdmin, Products: ProductsAdmin, Gallery, Orders };
  const Panel = panels[tab];
  return (
    <div className="container-page py-10">
      <h1 className="text-3xl font-bold">Admin</h1>
      <div className="my-6 flex flex-wrap gap-2">
        {TABS.map((t) => <button key={t} className={t === tab ? "btn-primary" : "btn-outline"} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <Panel />
    </div>
  );
}
