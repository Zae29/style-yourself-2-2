import { Router } from "express";
import Hairstyle from "../models/Hairstyle.js";
import { requireAuth } from "../middleware/auth.js";
import { withImage } from "../utils/serialize.js";

const router = Router();

// Rule-based scoring: texture match, face shape match, ratings, and categories the user has favorited.
router.get("/", requireAuth, async (req, res) => {
  const user = req.user;
  const styles = await Hairstyle.find({ active: true });
  const favIds = new Set(user.favorites.map(String));
  const favCategories = new Set(styles.filter((s) => favIds.has(String(s._id))).map((s) => s.category));

  const scored = styles.map((s) => {
    let score = 0;
    const reasons = [];
    if (s.suitableTextures.includes(user.hairTexture)) {
      score += 3;
      reasons.push(`Works with ${user.hairTexture.toLowerCase()} hair`);
    } else if (s.suitableTextures.length === 0) {
      score += 1;
    }
    if (user.faceShape && s.faceShapes.includes(user.faceShape)) {
      score += 2;
      reasons.push(`Suits a ${user.faceShape.toLowerCase()} face shape`);
    }
    if (favCategories.has(s.category) && !favIds.has(String(s._id))) {
      score += 1;
      reasons.push(`Similar to styles you saved`);
    }
    if (s.ratingCount > 0) {
      score += (s.ratingAvg / 5) * 1.5;
      if (s.ratingAvg >= 4) reasons.push(`Rated ${s.ratingAvg}/5 by customers`);
    }
    return { ...withImage(s), score: Math.round(score * 10) / 10, reasons };
  });

  scored.sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
  res.json({
    hairTexture: user.hairTexture,
    faceShape: user.faceShape,
    recommendations: scored.filter((s) => s.score > 0).slice(0, 12),
  });
});

export default router;
