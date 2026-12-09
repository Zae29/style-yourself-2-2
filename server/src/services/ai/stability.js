import { env } from "../../config/env.js";

const ENDPOINT = "https://api.stability.ai/v2beta/stable-image/edit/search-and-replace";

/** Replace the hair region of a photo using Stability AI's search-and-replace edit. */
export async function stabilityReplaceHair({ prompt, buffer, mime, signal }) {
  const form = new FormData();
  form.append("image", new Blob([buffer], { type: mime }), "selfie");
  form.append("prompt", prompt);
  form.append("search_prompt", "hair");
  form.append("output_format", "jpeg");

  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.stabilityKey}`, Accept: "image/*" },
    body: form,
    signal,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    let msg = text;
    try {
      const j = JSON.parse(text);
      msg = (j.errors && j.errors.join("; ")) || j.message || text;
    } catch {
      /* plain text */
    }
    throw new Error(`Stability: ${msg || res.statusText}`);
  }
  return { buffer: Buffer.from(await res.arrayBuffer()), mime: "image/jpeg" };
}
