import { env } from "../../config/env.js";

const API = "https://api.replicate.com/v1";

const headers = () => ({
  Authorization: `Bearer ${env.replicateToken}`,
  "Content-Type": "application/json",
});

async function readError(res) {
  const text = await res.text().catch(() => "");
  try {
    const j = JSON.parse(text);
    return j.detail || j.title || text;
  } catch {
    return text || res.statusText;
  }
}

/**
 * Run an image-editing model on Replicate and return the output image as a Buffer.
 * REPLICATE_MODEL may be "owner/name" (official model, latest version) or "owner/name:versionId".
 */
export async function replicateEdit({ prompt, imageDataUrl, signal }) {
  const [model, version] = env.replicateModel.split(":");
  const input = { prompt, input_image: imageDataUrl, output_format: "jpg", aspect_ratio: "match_input_image" };
  const url = version ? `${API}/predictions` : `${API}/models/${model}/predictions`;
  const body = version ? { version, input } : { input };

  // Prefer: wait keeps the request open up to 60s, which covers most edits in one round trip.
  const res = await fetch(url, {
    method: "POST",
    headers: { ...headers(), Prefer: "wait=60" },
    body: JSON.stringify(body),
    signal,
  });
  if (!res.ok) throw new Error(`Replicate: ${await readError(res)}`);
  let prediction = await res.json();

  while (["starting", "processing"].includes(prediction.status)) {
    await new Promise((r) => setTimeout(r, 1500));
    if (signal?.aborted) throw new Error("Timed out");
    const poll = await fetch(prediction.urls.get, { headers: headers(), signal });
    if (!poll.ok) throw new Error(`Replicate: ${await readError(poll)}`);
    prediction = await poll.json();
  }

  if (prediction.status !== "succeeded") {
    throw new Error(`Replicate: ${prediction.error || `prediction ${prediction.status}`}`);
  }
  const outUrl = Array.isArray(prediction.output) ? prediction.output[0] : prediction.output;
  if (!outUrl || typeof outUrl !== "string") throw new Error("Replicate: model returned no image");

  // Replicate output URLs expire, so download the image and keep our own copy.
  const img = await fetch(outUrl, { signal });
  if (!img.ok) throw new Error("Replicate: could not download output image");
  const mime = img.headers.get("content-type")?.split(";")[0] || "image/jpeg";
  return { buffer: Buffer.from(await img.arrayBuffer()), mime };
}
