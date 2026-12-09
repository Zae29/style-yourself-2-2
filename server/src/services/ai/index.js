import { env } from "../../config/env.js";
import { toDataUrl } from "../../utils/dataUrl.js";
import { replicateEdit } from "./replicate.js";
import { stabilityReplaceHair } from "./stability.js";
import { buildPreviewPrompt, buildStabilityPrompt, ANGLE_VIEWS, anglePrompt } from "./prompt.js";
import { buildLookPrompt } from "./looks.js";

export const aiStatus = () => ({
  replicate: Boolean(env.replicateToken),
  stability: Boolean(env.stabilityKey),
  demo: !env.replicateToken && !env.stabilityKey && env.aiDemoMode,
});

const withTimeout = (ms, parent) => {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  parent?.addEventListener("abort", () => ctrl.abort());
  return { signal: ctrl.signal, done: () => clearTimeout(t) };
};

/**
 * Front-view hairstyle preview. Tries Replicate first; if that fails or is not configured,
 * falls back to Stability. Returns { buffer, mime, provider }.
 */
export async function generatePreview({ selfie, hairstyle, texture, signal, deadline }) {
  const status = aiStatus();
  if (status.demo) return { ...selfie, provider: "demo" };

  const errors = [];
  if (status.replicate) {
    // Leave time for the fallback when Stability is configured.
    const budget = Math.max(5000, deadline - Date.now() - (status.stability ? 30000 : 0));
    const t = withTimeout(budget, signal);
    try {
      const out = await replicateEdit({
        prompt: buildPreviewPrompt(hairstyle, texture),
        imageDataUrl: toDataUrl(selfie.mime, selfie.buffer),
        signal: t.signal,
      });
      return { ...out, provider: "replicate" };
    } catch (e) {
      errors.push(e.name === "AbortError" ? "Replicate: timed out" : e.message);
    } finally {
      t.done();
    }
  }
  if (status.stability) {
    const t = withTimeout(Math.max(5000, deadline - Date.now()), signal);
    try {
      const out = await stabilityReplaceHair({
        prompt: buildStabilityPrompt(hairstyle, texture),
        buffer: selfie.buffer,
        mime: selfie.mime,
        signal: t.signal,
      });
      return { ...out, provider: "stability" };
    } catch (e) {
      errors.push(e.name === "AbortError" ? "Stability: timed out" : e.message);
    } finally {
      t.done();
    }
  }
  if (!errors.length) throw new Error("No AI provider is configured on the server");
  throw new Error(errors.join(" | "));
}

/**
 * Side and back views generated from a finished front preview. Runs the three views in parallel.
 * Needs Replicate: Stability's search-and-replace cannot change the camera angle.
 */
export async function generateAngles({ front, signal, deadline }) {
  const status = aiStatus();
  if (status.demo) return ANGLE_VIEWS.map((v) => ({ ...front, label: v.label, provider: "demo" }));
  if (!status.replicate) throw new Error("Angle views need a Replicate API token on the server");

  const t = withTimeout(Math.max(5000, deadline - Date.now()), signal);
  try {
    const frontUrl = toDataUrl(front.mime, front.buffer);
    const outs = await Promise.all(
      ANGLE_VIEWS.map((v) =>
        replicateEdit({ prompt: anglePrompt(v), imageDataUrl: frontUrl, signal: t.signal }).then((o) => ({
          ...o,
          label: v.label,
          provider: "replicate",
        }))
      )
    );
    return outs;
  } catch (e) {
    throw new Error(e.name === "AbortError" ? "Angle views timed out" : e.message);
  } finally {
    t.done();
  }
}

/**
 * Add glasses, sunglasses and/or an outfit to a finished hairstyle preview.
 * Needs Replicate: Stability's search-and-replace can swap clothing but cannot add glasses reliably.
 */
export async function generateLook({ front, eyewear, outfit, signal, deadline }) {
  const status = aiStatus();
  if (status.demo) return { ...front, provider: "demo" };
  if (!status.replicate) throw new Error("Glasses and outfits need a Replicate API token on the server");
  const t = withTimeout(Math.max(5000, deadline - Date.now()), signal);
  try {
    const out = await replicateEdit({
      prompt: buildLookPrompt(eyewear, outfit),
      imageDataUrl: toDataUrl(front.mime, front.buffer),
      signal: t.signal,
    });
    return { ...out, provider: "replicate" };
  } catch (e) {
    throw new Error(e.name === "AbortError" ? "Look generation timed out" : e.message);
  } finally {
    t.done();
  }
}
