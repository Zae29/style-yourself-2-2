import { Router } from "express";
import { z } from "zod";
import Review from "../models/Review.js";
import Hairstyle from "../models/Hairstyle.js";
import Stylist from "../models/Stylist.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { refreshRating } from "../services/ratings.js";
import { badRequest, forbidden, notFound } from "../utils/httpError.js";

const router = Router();

router.get("/", async (req, res) => {
  const { hairstyle, stylist } = req.query;
  if (!hairstyle && !stylist) throw badRequest("Pass hairstyle or stylist");
  const filter = hairstyle ? { hairstyle } : { stylist };
  const list = await Review.find(filter).sort({ createdAt: -1 }).limit(100).populate("user", "name");
  res.json(
    list.map((r) => ({
      id: String(r._id),
      rating: r.rating,
      comment: r.comment,
      createdAt: r.createdAt,
      userId: r.user ? String(r.user._id) : null,
      userName: r.user?.name || "Former customer",
    }))
  );
});

const schema = z
  .object({
    hairstyle: z.string().optional(),
    stylist: z.string().optional(),
    rating: z.coerce.number().int().min(1).max(5),
    comment: z.string().trim().max(1000).default(""),
  })
  .refine((b) => Boolean(b.hairstyle) !== Boolean(b.stylist), "Review either a hairstyle or a stylist");

// Creates the review, or updates the user's existing one for the same target.
router.post("/", requireAuth, validate(schema), async (req, res) => {
  const field = req.body.hairstyle ? "hairstyle" : "stylist";
  const id = req.body[field];
  const Model = field === "hairstyle" ? Hairstyle : Stylist;
  if (!(await Model.exists({ _id: id }))) throw notFound(`${field} not found`);
  const review = await Review.findOneAndUpdate(
    { user: req.user._id, [field]: id },
    { rating: req.body.rating, comment: req.body.comment },
    { new: true, upsert: true, runValidators: true, setDefaultsOnInsert: true }
  );
  await refreshRating(field, id);
  res.status(201).json({ id: String(review._id), rating: review.rating, comment: review.comment });
});

router.delete("/:id", requireAuth, async (req, res) => {
  const r = await Review.findById(req.params.id);
  if (!r) throw notFound("Review not found");
  if (String(r.user) !== String(req.user._id) && req.user.role !== "admin") throw forbidden();
  await r.deleteOne();
  await refreshRating(r.hairstyle ? "hairstyle" : "stylist", r.hairstyle || r.stylist);
  res.json({ message: "Review deleted" });
});

export default router;
