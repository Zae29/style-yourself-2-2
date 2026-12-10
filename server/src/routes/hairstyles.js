import { Router } from "express";
import { z } from "zod";
import Hairstyle from "../models/Hairstyle.js";
import Stylist from "../models/Stylist.js";
import { TEXTURES, FACE_SHAPES, CATEGORIES, MAINTENANCE } from "../models/constants.js";
import { requireAuth, requireAdmin, optionalAuth } from "../middleware/auth.js";
import { validate, validatePartial } from "../middleware/validate.js";
import { withImage } from "../utils/serialize.js";
import { notFound } from "../utils/httpError.js";

const router = Router();
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

router.get("/", optionalAuth, async (req, res) => {
  const { category, texture, q, all } = req.query;
  const filter = {};
  if (!(all === "true" && req.user?.role === "admin")) filter.active = true;
  if (CATEGORIES.includes(category)) filter.category = category;
  if (TEXTURES.includes(texture)) filter.suitableTextures = texture;
  if (typeof q === "string" && q.trim()) filter.name = { $regex: escapeRegex(q.trim()), $options: "i" };
  const items = await Hairstyle.find(filter).sort({ ratingAvg: -1, name: 1 }).limit(200);
  res.json(items.map(withImage));
});

router.get("/:id", async (req, res) => {
  const h = await Hairstyle.findById(req.params.id).populate("stylists", "name imageKey specialties ratingAvg ratingCount active");
  if (!h) throw notFound("Hairstyle not found");
  const out = withImage(h);
  out.stylists = h.stylists.filter((s) => s.active).map(withImage);
  res.json(out);
});

const schema = z.object({
  name: z.string().trim().min(1).max(100),
  category: z.enum(CATEGORIES),
  description: z.string().max(1000).default(""),
  aiPrompt: z.string().max(300).default(""),
  priceCents: z.coerce.number().int().min(0).default(0),
  durationMinutes: z.coerce.number().int().min(5).max(600).default(30),
  maintenance: z.enum(MAINTENANCE).default("Medium"),
  imageKey: z.string().nullable().optional(),
  imageUrl: z.string().url().nullable().optional().or(z.literal("").transform(() => null)),
  suitableTextures: z.array(z.enum(TEXTURES)).default([]),
  faceShapes: z.array(z.enum(FACE_SHAPES)).default([]),
  stylists: z.array(z.string()).default([]),
  active: z.boolean().default(true),
});

async function checkStylists(ids) {
  if (!ids?.length) return;
  const count = await Stylist.countDocuments({ _id: { $in: ids } });
  if (count !== ids.length) throw notFound("One or more stylists do not exist");
}

router.post("/", requireAuth, requireAdmin, validate(schema), async (req, res) => {
  await checkStylists(req.body.stylists);
  const h = await Hairstyle.create(req.body);
  res.status(201).json(withImage(h));
});

router.put("/:id", requireAuth, requireAdmin, validatePartial(schema), async (req, res) => {
  await checkStylists(req.body.stylists);
  const h = await Hairstyle.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!h) throw notFound("Hairstyle not found");
  res.json(withImage(h));
});

// Soft delete keeps reviews, bookings and gallery posts that point at it intact.
router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const h = await Hairstyle.findByIdAndUpdate(req.params.id, { active: false }, { new: true });
  if (!h) throw notFound("Hairstyle not found");
  res.json({ message: "Hairstyle hidden from the catalog" });
});

export default router;
