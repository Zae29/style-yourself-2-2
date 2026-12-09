import { Router } from "express";
import { z } from "zod";
import Product from "../models/Product.js";
import { requireAuth, requireAdmin, optionalAuth } from "../middleware/auth.js";
import { validate, validatePartial } from "../middleware/validate.js";
import { withImage } from "../utils/serialize.js";
import { notFound } from "../utils/httpError.js";

const router = Router();

router.get("/", optionalAuth, async (req, res) => {
  const filter = req.query.all === "true" && req.user?.role === "admin" ? {} : { active: true };
  const list = await Product.find(filter).sort({ name: 1 });
  res.json(list.map(withImage));
});

router.get("/:id", async (req, res) => {
  const p = await Product.findById(req.params.id);
  if (!p || !p.active) throw notFound("Product not found");
  res.json(withImage(p));
});

const schema = z.object({
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).default(""),
  priceCents: z.coerce.number().int().min(50, "Minimum price is $0.50"),
  imageKey: z.string().nullable().optional(),
  imageUrl: z.string().url().nullable().optional().or(z.literal("").transform(() => null)),
  stock: z.coerce.number().int().min(0).default(0),
  active: z.boolean().default(true),
});

router.post("/", requireAuth, requireAdmin, validate(schema), async (req, res) => {
  res.status(201).json(withImage(await Product.create(req.body)));
});

router.put("/:id", requireAuth, requireAdmin, validatePartial(schema), async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!p) throw notFound("Product not found");
  res.json(withImage(p));
});

router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, { active: false });
  if (!p) throw notFound("Product not found");
  res.json({ message: "Product hidden from the shop" });
});

export default router;
