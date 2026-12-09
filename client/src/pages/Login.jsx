import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { errorMessage } from "../lib/api.js";
import { FACE_SHAPES, TEXTURES } from "../lib/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Alert } from "../components/ui.jsx";

function AuthShell({ title, children, footer }) {
  return (
    <div className="container-page flex max-w-md flex-col py-16">
      <h1 className="text-center text-3xl font-bold">{title}</h1>
      <div className="card mt-8 p-6">{children}</div>
      <p className="mt-4 text-center text-sm text-gray-600">{footer}</p>
    </div>
  );
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await login(form.email, form.password);
      navigate(location.state?.from || "/", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Welcome back" footer={<>New here? <Link to="/register" state={location.state} className="font-semibold underline">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="email">Email</label>
          <input id="email" type="email" autoComplete="email" className="input" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="current-password" className="input" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
        </div>
        <Alert>{error}</Alert>
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Logging in..." : "Log in"}</button>
      </form>
    </AuthShell>
  );
}

export function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "", hairTexture: "Straight", faceShape: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError("");
    setBusy(true);
    try {
      await register({ ...form, faceShape: form.faceShape || null });
      navigate(location.state?.from || "/for-you", { replace: true });
    } catch (err) {
      setError(errorMessage(err));
      setBusy(false);
    }
  };

  return (
    <AuthShell title="Create your account" footer={<>Already have an account? <Link to="/login" state={location.state} className="font-semibold underline">Log in</Link></>}>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="label" htmlFor="name">Name</label>
          <input id="name" autoComplete="name" className="input" required value={form.name} onChange={set("name")} />
        </div>
        <div>
          <label className="label" htmlFor="remail">Email</label>
          <input id="remail" type="email" autoComplete="email" className="input" required value={form.email} onChange={set("email")} />
        </div>
        <div>
          <label className="label" htmlFor="rpassword">Password</label>
          <input id="rpassword" type="password" autoComplete="new-password" minLength={8} className="input" required value={form.password} onChange={set("password")} />
          <p className="mt-1 text-xs text-gray-500">At least 8 characters.</p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="tex">Hair texture</label>
            <select id="tex" className="input" value={form.hairTexture} onChange={set("hairTexture")}>
              {TEXTURES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="face">Face shape</label>
            <select id="face" className="input" value={form.faceShape} onChange={set("faceShape")}>
              <option value="">Not sure</option>
              {FACE_SHAPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <Alert>{error}</Alert>
        <button className="btn-primary w-full" disabled={busy}>{busy ? "Creating..." : "Create account"}</button>
      </form>
    </AuthShell>
  );
}
