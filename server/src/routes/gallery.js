import { Router } from "express";
import { z } from "zod";
import GalleryPost from "../models/GalleryPost.js";
import AiJob from "../models/AiJob.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { imagePath } from "../services/images.js";
import { badRequest, forbidden, notFound } from "../utils/httpError.js";

const router = Router();

const shape = (p) => ({
  id: String(p._id),
  image: imagePath(p.imageKey),
  caption: p.caption,
  status: p.status,
  hairstyle: p.hairstyle ? { id: String(p.hairstyle._id), name: p.hairstyle.name } : null,
  userName: p.user?.name ? p.user.name.split(" ")[0] : "Guest",
  userId: p.user ? String(p.user._id) : null,
  createdAt: p.createdAt,
});

const pop = (q) => q.populate("hairstyle", "name").populate("user", "name");

router.get("/", async (_req, res) => {
  const posts = await pop(GalleryPost.find({ status: "approved" }).sort({ createdAt: -1 }).limit(100));
  res.json(posts.map(shape));
});

router.get("/mine", requireAuth, async (req, res) => {
  const posts = await pop(GalleryPost.find({ user: req.user._id }).sort({ createdAt: -1 }));
  res.json(posts.map(shape));
});

router.get("/moderation", requireAuth, requireAdmin, async (_req, res) => {
  const posts = await pop(GalleryPost.find({ status: "pending" }).sort({ createdAt: 1 }));
  res.json(posts.map(shape));
});

router.get("/:id", async (req, res) => {
  const p = await pop(GalleryPost.findOne({ _id: req.params.id, status: "approved" }));
  if (!p) throw notFound("Post not found");
  res.json(shape(p));
});

router.post(
  "/",
  requireAuth,
  validate(z.object({ jobId: z.string().min(1), caption: z.string().trim().max(280).default("") })),
  async (req, res) => {
    const job = await AiJob.findById(req.body.jobId);
    if (!job) throw notFound("Preview not found");
    if (String(job.user) !== String(req.user._id)) throw forbidden();
    if (job.status !== "done" || !job.results.length) throw badRequest("Only finished previews can be shared");
    if (job.provider === "demo") throw badRequest("Demo previews cannot be shared");
    const exists = await GalleryPost.findOne({ job: job._id });
    if (exists) throw badRequest("You already shared this preview");
    const post = await GalleryPost.create({
      user: req.user._id,
      job: job._id,
      imageKey: job.results[0].key,
      hairstyle: job.hairstyle,
      caption: req.body.caption,
    });
    res.status(201).json(shape(await pop(GalleryPost.findById(post._id))));
  }
);

router.patch(
  "/:id/status",
  requireAuth,
  requireAdmin,
  validate(z.object({ status: z.enum(["approved", "rejected", "pending"]) })),
  async (req, res) => {
    const p = await pop(GalleryPost.findByIdAndUpdate(req.params.id, { status: req.body.status }, { new: true }));
    if (!p) throw notFound("Post not found");
    res.json(shape(p));
  }
);

router.delete("/:id", requireAuth, async (req, res) => {
  const p = await GalleryPost.findById(req.params.id);
  if (!p) throw notFound("Post not found");
  if (String(p.user) !== String(req.user._id) && req.user.role !== "admin") throw forbidden();
  await p.deleteOne();
  res.json({ message: "Post removed" });
});

export default router;
