import { Router } from "express";
import { z } from "zod";
import AiJob from "../models/AiJob.js";
import Hairstyle from "../models/Hairstyle.js";
import { TEXTURES } from "../models/constants.js";
import { env } from "../config/env.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { aiLimiter } from "../middleware/rateLimits.js";
import { aiStatus } from "../services/ai/index.js";
import { EYEWEAR, OUTFITS, EYEWEAR_IDS, OUTFIT_IDS, lookLabel } from "../services/ai/looks.js";
import { enqueue, expireStaleJob } from "../services/jobs.js";
import { saveImage, sha256, imagePath } from "../services/images.js";
import { parseImageDataUrl } from "../utils/dataUrl.js";
import { forbidden, HttpError, notFound } from "../utils/httpError.js";

const router = Router();

const shape = (j) => ({
  id: String(j._id),
  type: j.type,
  status: j.status,
  hairstyle: j.hairstyle?.name ? { id: String(j.hairstyle._id), name: j.hairstyle.name } : String(j.hairstyle),
  hairTexture: j.hairTexture,
  eyewear: j.eyewear || null,
  outfit: j.outfit || null,
  lookLabel: lookLabel(j.eyewear, j.outfit) || null,
  provider: j.provider,
  error: j.error,
  results: (j.results || []).map((r) => ({ label: r.label, key: r.key, url: imagePath(r.key) })),
  createdAt: j.createdAt,
  startedAt: j.startedAt,
  finishedAt: j.finishedAt,
  timeoutMs: env.aiTimeoutMs,
});

router.get("/status", (_req, res) => res.json({ ...aiStatus(), timeoutMs: env.aiTimeoutMs }));

// Glasses, sunglasses and outfits customers can add to a preview.
router.get("/looks", (_req, res) =>
  res.json({
    eyewear: EYEWEAR.map(({ id, group, label }) => ({ id, group, label })),
    outfits: OUTFITS.map(({ id, kids, label }) => ({ id, kids, label })),
  })
);

const createSchema = z
  .object({
    type: z.enum(["preview", "look", "angles"]).default("preview"),
    hairstyleId: z.string().min(1, "Choose a hairstyle"),
    image: z.string().min(1, "Upload a photo first"),
    hairTexture: z.enum(TEXTURES).optional(),
    eyewear: z.enum(EYEWEAR_IDS, { message: "Unknown glasses option" }).nullable().optional(),
    outfit: z.enum(OUTFIT_IDS, { message: "Unknown outfit option" }).nullable().optional(),
  })
  .refine((b) => b.type !== "look" || b.eyewear || b.outfit, "Choose glasses, shades or an outfit");

router.post("/jobs", requireAuth, aiLimiter, validate(createSchema), async (req, res) => {
  const s = aiStatus();
  if (!s.replicate && !s.stability && !s.demo) {
    throw new HttpError(503, "AI previews are not configured on the server yet");
  }
  const hairstyle = await Hairstyle.findOne({ _id: req.body.hairstyleId, active: true });
  if (!hairstyle) throw notFound("Hairstyle not found");

  const { buffer, mime } = parseImageDataUrl(req.body.image, 4 * 1024 * 1024);
  const hash = sha256(buffer);
  const hairTexture = req.body.hairTexture || req.user.hairTexture;
  // Accessories only apply to looks and 360° views; a plain preview is always hair only.
  const withLook = req.body.type !== "preview";
  const key = {
    user: req.user._id,
    selfieHash: hash,
    hairstyle: hairstyle._id,
    hairTexture,
    eyewear: withLook ? req.body.eyewear || null : null,
    outfit: withLook ? req.body.outfit || null : null,
    type: req.body.type,
  };

  // Cache: same photo + style + texture already finished, or still running -> reuse it.
  const existing = await AiJob.findOne({ ...key, status: { $in: ["done", "queued", "processing"] } }).sort({ createdAt: -1 });
  if (existing) {
    await expireStaleJob(existing);
    if (existing.status !== "failed") {
      return res.json({ ...shape(existing), cached: existing.status === "done" });
    }
  }

  const selfie = await saveImage({ buffer, mime, kind: "selfie", owner: req.user._id });
  const job = await AiJob.create({ ...key, selfieKey: selfie.key });
  await enqueue(job._id);
  res.status(202).json({ ...shape(job), cached: false });
});

router.get("/jobs", requireAuth, async (req, res) => {
  const list = await AiJob.find({ user: req.user._id, status: "done" })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate("hairstyle", "name");
  res.json(list.map(shape));
});

router.get("/jobs/:id", requireAuth, async (req, res) => {
  const job = await AiJob.findById(req.params.id).populate("hairstyle", "name");
  if (!job) throw notFound("Job not found");
  if (String(job.user) !== String(req.user._id)) throw forbidden();
  await expireStaleJob(job);
  res.json(shape(job));
});

export default router;
