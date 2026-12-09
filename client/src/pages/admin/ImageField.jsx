import { useState } from "react";
import api, { assetUrl, errorMessage } from "../../lib/api.js";
import { resizeImage } from "../../lib/image.js";

/** Uploads a catalog image and reports its key. */
export default function ImageField({ value, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const onFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setBusy(true);
    try {
      const image = await resizeImage(file, 1200);
      const { data } = await api.post("/images", { image });
      onChange(data.key);
    } catch (err) {
      setError(err.response ? errorMessage(err) : err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div>
      <span className="label">Photo</span>
      <div className="flex items-center gap-3">
        {value ? <img src={assetUrl(`/api/images/${value}`)} alt="" className="h-16 w-16 rounded-lg object-cover" /> : <div className="h-16 w-16 rounded-lg bg-stone-200" />}
        <input type="file" accept="image/*" onChange={onFile} disabled={busy} className="text-sm" />
        {value && <button type="button" className="text-sm text-red-600 underline" onClick={() => onChange(null)}>Remove</button>}
      </div>
      {busy && <p className="mt-1 text-xs text-gray-500">Uploading...</p>}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
