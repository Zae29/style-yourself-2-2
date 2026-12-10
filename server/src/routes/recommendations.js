import { Router } from "express";
import { requireAuth } from "../middleware/auth.js";
import { withImage } from "../utils/serialize.js";
import { rankStyles } from "../services/taste.js";

const router = Router();

// Styles ranked by hair profile, customer ratings, and taste learned from swipes, saves and try-ons.
// Styles the customer swiped left on are left out.
router.get("/", requireAuth, async (req, res) => {
  const { taste, ranked } = await rankStyles(req.user);
  res.json({
    hairTexture: req.user.hairTexture,
    faceShape: req.user.faceShape,
    learnedFrom: taste.signalCount,
    recommendations: ranked
      .filter((r) => r.score > 0 && !(taste.swipedIds.has(String(r.style._id)) && !taste.likedIds.has(String(r.style._id))))
      .slice(0, 12)
      .map((r) => ({ ...withImage(r.style), score: r.score, match: r.match, reasons: r.reasons })),
  });
});

export default router;
