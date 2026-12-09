import { Router } from "express";
import { z } from "zod";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { getImage, saveImage, imagePath } from "../services/images.js";
import { parseImageDataUrl } from "../utils/dataUrl.js";
import { notFound } from "../utils/httpError.js";

const router = Router();

// Serves result and catalog images. Selfies are never served back.
router.get("/:key", async (req, res) => {
  const img = await getImage(req.params.key);
  if (!img || img.kind === "selfie") throw notFound("Image not found");
  res.set("Content-Type", img.mime);
  res.set("Cache-Control", "public, max-age=31536000, immutable");
  res.send(img.data);
});

// Admin upload for catalog images (hairstyles, stylists, products).
router.post("/", requireAuth, requireAdmin, validate(z.object({ image: z.string() })), async (req, res) => {
  const { buffer, mime } = parseImageDataUrl(req.body.image);
  const doc = await saveImage({ buffer, mime, kind: "catalog", owner: req.user._id });
  res.status(201).json({ key: doc.key, url: imagePath(doc.key) });
});

export default router;
