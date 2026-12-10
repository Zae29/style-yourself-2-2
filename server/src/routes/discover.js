import { Router } from "express";
import { z } from "zod";
import Swipe from "../models/Swipe.js";
import Hairstyle from "../models/Hairstyle.js";
import AiJob from "../models/AiJob.js";
import { requireAuth } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { withImage } from "../utils/serialize.js";
import { buildTaste, rankStyles, scoreStyle, dailyHash } from "../services/taste.js";
import { findEyewear, findOutfit } from "../services/ai/looks.js";
import { notFound } from "../utils/httpError.js";

const router = Router();
router.use(requireAuth);

const card = ({ style, match, reasons }, extra = {}) => ({ ...withImage(style), match, reasons, ...extra });

// Next cards to swipe: styles the customer has not swiped yet, best matches first.
// Every fourth card is picked from further down the list so the deck does not get stuck in one lane.
router.get("/deck", async (req, res) => {
  const limit = Math.min(30, Math.max(1, Number(req.query.limit) || 12));
  const { taste, ranked } = await rankStyles(req.user);
  const pool = ranked.filter((r) => !taste.swipedIds.has(String(r.style._id)));
  const deck = [];
  const used = new Set();
  let top = 0;
  for (let i = 0; deck.length < limit && used.size < pool.length; i++) {
    let pick;
    if (i % 4 === 3 && pool.length > 8) {
      const lower = pool.slice(Math.floor(pool.length / 2)).filter((r) => !used.has(r));
      if (lower.length) pick = { ...lower[Math.floor(Math.random() * lower.length)], explore: true };
    }
    if (!pick) {
      while (top < pool.length && used.has(pool[top])) top++;
      if (top >= pool.length) break;
      pick = pool[top];
    }
    used.add(pool.find((r) => r.style === pick.style));
    deck.push(card(pick, pick.explore ? { reasons: ["Something different to try", ...pick.reasons].slice(0, 3) } : {}));
  }
  res.json({ cards: deck, remaining: pool.length, learnedFrom: taste.signalCount });
});

const swipeSchema = z.object({
  hairstyleId: z.string().min(1),
  action: z.enum(["like", "pass", "save"]),
});

// Record a swipe. "save" is a like that also adds the style to the customer's saved styles.
router.post("/swipe", validate(swipeSchema), async (req, res) => {
  const { hairstyleId, action } = req.body;
  if (!(await Hairstyle.exists({ _id: hairstyleId, active: true }))) throw notFound("Hairstyle not found");
  await Swipe.findOneAndUpdate(
    { user: req.user._id, hairstyle: hairstyleId },
    { action: action === "pass" ? "pass" : "like" },
    { upsert: true, new: true, runValidators: true }
  );
  if (action === "save") {
    req.user.favorites.addToSet(hairstyleId);
    await req.user.save();
  }
  const likes = await Swipe.countDocuments({ user: req.user._id, action: "like" });
  res.status(201).json({ ok: true, likes, user: req.user.toPublic() });
});

// Undo the last swipe on a style (the deck's undo button). ?unsave=1 also removes it from saved
// styles, for undoing a "save" swipe.
router.delete("/swipe/:hairstyleId", async (req, res) => {
  await Swipe.deleteOne({ user: req.user._id, hairstyle: req.params.hairstyleId });
  if (req.query.unsave === "1") {
    req.user.favorites.pull(req.params.hairstyleId);
    await req.user.save();
  }
  res.json({ ok: true, user: req.user.toPublic() });
});

// Start over: forget all swipes (saved styles stay saved).
router.post("/reset", async (req, res) => {
  const r = await Swipe.deleteMany({ user: req.user._id });
  res.json({ cleared: r.deletedCount });
});

// Styles the customer liked, with their current match score.
router.get("/likes", async (req, res) => {
  const taste = await buildTaste(req.user);
  const styles = await Hairstyle.find({ _id: { $in: [...taste.likedIds] }, active: true });
  const out = styles
    .map((s) => card({ style: s, ...scoreStyle(s, req.user, taste) }))
    .sort((a, b) => b.match - a.match);
  res.json(out);
});

const EVERYDAY_OUTFITS = {
  adult: ["casual-tee", "denim-jacket", "button-down", "hoodie", "athleisure", "turtleneck"],
  kids: ["kids-tee", "kids-hoodie", "kids-polo"],
};

const mostCommon = (values) => {
  const counts = new Map();
  for (const v of values) if (v) counts.set(v, (counts.get(v) || 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || null;
};

// Today's look: an easy-to-wear hairstyle from the customer's top matches, with eyewear and an
// outfit drawn from what they have tried before. It changes once a day and stays put all day.
router.get("/today", async (req, res) => {
  const date = /^\d{4}-\d{2}-\d{2}$/.test(String(req.query.date || "")) ? req.query.date : new Date().toISOString().slice(0, 10);
  const { taste, ranked } = await rankStyles(req.user);
  if (!ranked.length) return res.json({ date, look: null });

  const everyday = ranked.filter((r) => r.style.maintenance !== "High");
  const candidates = (everyday.length ? everyday : ranked).slice(0, 5);
  const seed = dailyHash(`${req.user._id}:${date}`);
  const pick = candidates[seed % candidates.length];
  const kids = pick.style.category === "Kids";

  // Learn eyewear and outfit habits from the looks this customer has generated.
  const looks = await AiJob.find({ user: req.user._id, status: "done", type: { $in: ["look", "angles"] } })
    .select("eyewear outfit")
    .sort({ createdAt: -1 })
    .limit(50);
  const usedEyewear = looks.filter((l) => l.eyewear);
  const eyewearId = looks.length && usedEyewear.length / looks.length >= 1 / 3 ? mostCommon(usedEyewear.map((l) => l.eyewear)) : null;

  const favOutfit = mostCommon(looks.map((l) => l.outfit).filter((o) => findOutfit(o)?.kids === kids));
  const rotation = EVERYDAY_OUTFITS[kids ? "kids" : "adult"];
  const outfitId = favOutfit || rotation[(seed >>> 8) % rotation.length];

  const eyewear = findEyewear(eyewearId);
  const outfit = findOutfit(outfitId);
  const notes = [];
  if (pick.style.maintenance === "Low") notes.push("Low maintenance, easy to keep up day to day");
  else if (pick.style.maintenance === "Medium") notes.push("Moderate upkeep, works for every day");
  notes.push(favOutfit ? `Paired with the ${outfit.label.toLowerCase()} you often try` : `Everyday outfit pick: ${outfit.label.toLowerCase()}`);
  if (eyewear) notes.push(`With the ${eyewear.label.toLowerCase()} you usually choose`);

  res.json({
    date,
    learnedFrom: taste.signalCount,
    look: {
      hairstyle: card(pick),
      eyewear: eyewear && { id: eyewear.id, label: eyewear.label, group: eyewear.group },
      outfit: outfit && { id: outfit.id, label: outfit.label },
      notes,
    },
  });
});

export default router;
