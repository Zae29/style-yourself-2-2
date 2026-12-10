import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import api, { assetUrl, errorMessage } from "../lib/api.js";
import { resizeImage } from "../lib/image.js";
import { TEXTURES } from "../lib/format.js";
import { useAuth } from "../context/AuthContext.jsx";
import AngleViewer from "./AngleViewer.jsx";
import LookPicker from "./LookPicker.jsx";
import { Alert, Spinner } from "./ui.jsx";

const POLL_MS = 2500;

/** Polls a job until it finishes. Returns { job, elapsed }. */
function useJob(jobId) {
  const [job, setJob] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!jobId) return;
    let stop = false;
    const started = Date.now();
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000);
    const poll = async () => {
      try {
        const { data } = await api.get(`/ai/jobs/${jobId}`);
        if (stop) return;
        setJob(data);
        if (data.status === "done" || data.status === "failed") return clearInterval(tick);
      } catch (e) {
        if (stop) return;
        setJob({ status: "failed", error: errorMessage(e) });
        return clearInterval(tick);
      }
      setTimeout(() => !stop && poll(), POLL_MS);
    };
    poll();
    return () => {
      stop = true;
      clearInterval(tick);
    };
  }, [jobId]);
  return { job, elapsed };
}

function Progress({ elapsed, limit, label }) {
  const pct = Math.min(95, (elapsed / limit) * 100);
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4" aria-live="polite">
      <div className="flex items-center gap-3 text-sm font-medium">
        <Spinner className="h-4 w-4" /> {label} · {elapsed}s
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-gray-100">
        <div className="h-full rounded-full bg-brand transition-all duration-1000" style={{ width: `${pct}%` }} />
      </div>
      <p className="mt-2 text-xs text-gray-500">Stops automatically after {limit} seconds if the AI service has not answered.</p>
    </div>
  );
}

export default function TryOn({ hairstyle }) {
  const { user } = useAuth();
  const location = useLocation();
  const [photo, setPhoto] = useState(null);
  const [texture, setTexture] = useState(user?.hairTexture || "Straight");
  const [previewId, setPreviewId] = useState(null);
  const [lookId, setLookId] = useState(null);
  const [lookOptions, setLookOptions] = useState(null);
  // Links such as "Try today's look" preselect eyewear and outfit with ?eyewear=&outfit=
  const [params] = useSearchParams();
  const [choice, setChoice] = useState({ eyewear: params.get("eyewear") || null, outfit: params.get("outfit") || null });
  const preset = Boolean(params.get("eyewear") || params.get("outfit"));
  const [anglesId, setAnglesId] = useState(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState(null);
  const [shared, setShared] = useState("");
  const fileRef = useRef(null);

  const preview = useJob(previewId);
  const look = useJob(lookId);
  const angles = useJob(anglesId);

  useEffect(() => {
    api.get("/ai/status").then(({ data }) => setStatus(data)).catch(() => {});
    api.get("/ai/looks").then(({ data }) => setLookOptions(data)).catch(() => {});
  }, []);
  useEffect(() => {
    if (user) setTexture(user.hairTexture);
  }, [user]);

  if (!user) {
    return (
      <div className="card p-6 text-center">
        <h3 className="text-lg font-semibold">Try this style on your photo</h3>
        <p className="mt-1 text-sm text-gray-600">Log in so we can match the preview to your hair texture and save your results.</p>
        <Link to="/login" state={{ from: location.pathname }} className="btn-primary mt-4">Log in to try it on</Link>
      </div>
    );
  }

  const limit = Math.round((status?.timeoutMs || 120000) / 1000);
  const configured = status && (status.replicate || status.stability || status.demo);

  const onFile = async (e) => {
    setError("");
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setPhoto(await resizeImage(file));
      setPreviewId(null);
      setLookId(null);
      setAnglesId(null);
      setShared("");
    } catch (err) {
      setError(err.message);
    }
  };

  const start = async (type) => {
    setError("");
    try {
      // A 360° view spins whatever is on screen: the plain preview or the finished look.
      const accessories = type === "look" ? choice : type === "angles" ? applied : {};
      const { data } = await api.post("/ai/jobs", { type, hairstyleId: hairstyle.id, image: photo, hairTexture: texture, ...accessories });
      setAnglesId(null);
      setShared("");
      if (type === "preview") {
        setLookId(null);
        setPreviewId(data.id);
      } else if (type === "look") setLookId(data.id);
      else setAnglesId(data.id);
    } catch (e) {
      setError(errorMessage(e));
    }
  };

  const share = async () => {
    try {
      const job = lookDone ? look.job : preview.job;
      const caption = lookDone ? `${hairstyle.name} with ${look.job.lookLabel}` : `${hairstyle.name} (${texture})`;
      await api.post("/gallery", { jobId: job.id, caption });
      setShared("Sent to the gallery. It appears publicly once a moderator approves it.");
    } catch (e) {
      setShared(errorMessage(e));
    }
  };

  const busy = (j) => j.job && (j.job.status === "queued" || j.job.status === "processing");
  const previewBusy = (previewId && !preview.job) || busy(preview);
  const anglesBusy = (anglesId && !angles.job) || busy(angles);
  const frontUrl = preview.job?.status === "done" ? preview.job.results[0]?.url : null;
  const lookBusy = (lookId && !look.job) || busy(look);
  const lookDone = look.job?.status === "done";
  const applied = lookDone ? { eyewear: look.job.eyewear, outfit: look.job.outfit } : { eyewear: null, outfit: null };
  const shownUrl = lookDone ? look.job.results[0]?.url : frontUrl;

  return (
    <div className="card space-y-5 p-6">
      <div>
        <h3 className="text-lg font-semibold">Try it on</h3>
        {preset && <p className="mt-1 text-sm font-medium text-brand">Today's look picks are ready in "Complete the look" after your preview.</p>}
        <p className="text-sm text-gray-600">Use a clear, front-facing photo with your hair visible. Photos are deleted from our servers after 24 hours.</p>
      </div>

      {status && !configured && <Alert tone="info">AI previews are not switched on for this site yet.</Alert>}
      {status?.demo && <Alert tone="info">Demo mode: no AI key is set on the server, so previews show your original photo.</Alert>}

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="label">Your photo</span>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" capture="user" onChange={onFile} className="hidden" />
          <button type="button" onClick={() => fileRef.current?.click()} className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-stone-50 text-sm text-gray-500 hover:border-gray-500">
            {photo ? <img src={photo} alt="Your upload" className="h-full w-full object-cover" /> : "Tap to upload or take a photo"}
          </button>
        </div>
        <div className="flex flex-col gap-4">
          <div>
            <label className="label" htmlFor="texture">Hair texture</label>
            <select id="texture" className="input" value={texture} onChange={(e) => setTexture(e.target.value)}>
              {TEXTURES.map((t) => <option key={t}>{t}</option>)}
            </select>
            <p className="mt-1 text-xs text-gray-500">From your profile. Change it here for this preview only.</p>
          </div>
          <button className="btn-accent" disabled={!photo || previewBusy || !configured} onClick={() => start("preview")}>
            {previewBusy ? "Working..." : "Preview this style"}
          </button>
          {frontUrl && (
            <button className="btn-outline" disabled={anglesBusy || lookBusy} onClick={() => start("angles")}>
              {anglesBusy ? "Working..." : lookDone ? "Show 360° view of this look" : "Show 360° view"}
            </button>
          )}
        </div>
      </div>

      <Alert>{error}</Alert>

      {previewBusy && <Progress elapsed={preview.elapsed} limit={limit} label="Creating your preview" />}
      {preview.job?.status === "failed" && <Alert>Preview failed: {preview.job.error}</Alert>}

      {frontUrl && !angles.job?.results?.length && (
        <div>
          <img src={assetUrl(shownUrl)} alt={lookDone ? `${hairstyle.name} with ${look.job.lookLabel}` : `Preview of ${hairstyle.name}`} className="w-full rounded-2xl" />
          {lookDone && (
            <div className="mt-2 flex items-center justify-between text-sm">
              <span className="font-medium">With {look.job.lookLabel}</span>
              <button className="underline" onClick={() => setLookId(null)}>Show hair only</button>
            </div>
          )}
          <div className="mt-3 flex flex-wrap gap-2">
            <a className="btn-outline" href={assetUrl(shownUrl)} download={`style-yourself-${hairstyle.name}.jpg`} target="_blank" rel="noreferrer">Download</a>
            {preview.job.provider !== "demo" && <button className="btn-outline" onClick={share} disabled={Boolean(shared)}>Share to gallery</button>}
            <Link className="btn-primary" to={`/book?hairstyle=${hairstyle.id}`}>Book this style</Link>
          </div>
          {shared && <p className="mt-2 text-sm text-gray-600">{shared}</p>}
        </div>
      )}

      {frontUrl && (
        <LookPicker
          options={lookOptions}
          category={hairstyle.category}
          eyewear={choice.eyewear}
          outfit={choice.outfit}
          onChange={(patch) => setChoice((c) => ({ ...c, ...patch }))}
          onApply={() => start("look")}
          busy={lookBusy}
          disabled={anglesBusy}
        />
      )}
      {lookBusy && <Progress elapsed={look.elapsed} limit={limit} label="Adding your glasses and outfit" />}
      {look.job?.status === "failed" && <Alert>Look failed: {look.job.error}</Alert>}

      {anglesBusy && <Progress elapsed={angles.elapsed} limit={limit} label="Rendering side and back views" />}
      {angles.job?.status === "failed" && <Alert>360° view failed: {angles.job.error}</Alert>}
      {angles.job?.status === "done" && (
        <div>
          {angles.job.lookLabel && <p className="mb-2 text-sm font-medium">360° view with {angles.job.lookLabel}</p>}
          <AngleViewer views={angles.job.results} />
          <button className="mt-2 text-sm underline" onClick={() => setAnglesId(null)}>Back to the photo</button>
          <p className="mt-2 text-xs text-gray-500">Side and back views are generated by AI from your front preview, so small details can differ between angles.</p>
        </div>
      )}
    </div>
  );
}
