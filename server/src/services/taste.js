// Personal matching. Each customer gets a taste profile built from what they do in the app:
// swipes (like / pass), saved styles, and hairstyles they ran AI previews on.
// Styles are then scored with their hair profile (texture, face shape), customer ratings,
// and that learned taste. The math is plain weighted counting, so it is easy to adjust.
import Swipe from "../models/Swipe.js";
import AiJob from "../models/AiJob.js";
import Hairstyle from "../models/Hairstyle.js";

const SIGNAL = { like: 1, save: 1.5, tried: 0.5, pass: -0.7 };

// How much each kind of feature counts once the profile has learned it.
const FEATURE_WEIGHT = { cat: 2, tex: 1, face: 1, maint: 1.5, price: 1, stylist: 1 };

const priceBand = (cents) => (cents <= 0 ? null : cents < 3000 ? "budget" : cents < 7000 ? "mid" : "premium");

function features(style) {
  const out = [`cat:${style.category}`, `maint:${style.maintenance || "Medium"}`];
  for (const t of style.suitableTextures || []) out.push(`tex:${t}`);
  for (const f of style.faceShapes || []) out.push(`face:${f}`);
  const band = priceBand(style.priceCents);
  if (band) out.push(`price:${band}`);
  for (const s of style.stylists || []) out.push(`stylist:${s}`);
  return out;
}

/** Build the customer's learned taste: feature -> affinity between about -1 and 1. */
export async function buildTaste(user) {
  const [swipes, tried] = await Promise.all([
    Swipe.find({ user: user._id }).select("hairstyle action"),
    AiJob.distinct("hairstyle", { user: user._id, status: "done" }),
  ]);
  const signals = new Map(); // hairstyleId -> weight
  const add = (id, w) => signals.set(String(id), (signals.get(String(id)) || 0) + w);
  for (const s of swipes) add(s.hairstyle, SIGNAL[s.action]);
  for (const f of user.favorites || []) add(f, SIGNAL.save);
  for (const id of tried) add(id, SIGNAL.tried);

  const styles = await Hairstyle.find({ _id: { $in: [...signals.keys()] } });
  const sums = new Map();
  const counts = new Map();
  for (const st of styles) {
    const w = signals.get(String(st._id));
    for (const f of features(st)) {
      sums.set(f, (sums.get(f) || 0) + w);
      counts.set(f, (counts.get(f) || 0) + 1);
    }
  }
  // +2 in the denominator keeps one swipe from swinging the profile too far.
  const affinity = new Map();
  for (const [f, sum] of sums) affinity.set(f, sum / ((counts.get(f) || 0) + 2));

  return {
    affinity,
    swipedIds: new Set(swipes.map((s) => String(s.hairstyle))),
    likedIds: new Set(swipes.filter((s) => s.action === "like").map((s) => String(s.hairstyle))),
    signalCount: signals.size,
  };
}

const CATEGORY_WORD = { Kids: "kids'", Adults: "adult", Men: "men's", Women: "women's" };
const article = (word) => (/^[aeiou]/i.test(word) ? "an" : "a");

const LABEL = {
  cat: (v) => `You like ${CATEGORY_WORD[v] || v.toLowerCase()} styles`,
  maint: (v) => `You lean toward ${v.toLowerCase()}-maintenance looks`,
  price: (v) => `In the price range you usually pick`,
  stylist: () => `From a stylist whose work you like`,
  tex: (v) => `You like styles for ${v.toLowerCase()} hair`,
  face: (v) => `Similar to looks you liked for ${v.toLowerCase()} faces`,
};

/** Score one style for a customer. Returns { score, match (0-100), reasons[] }. */
export function scoreStyle(style, user, taste) {
  let score = 0;
  const reasons = [];
  if (style.suitableTextures?.includes(user.hairTexture)) {
    score += 3;
    reasons.push(`Works with ${user.hairTexture.toLowerCase()} hair`);
  } else if (!style.suitableTextures?.length) {
    score += 1;
  } else {
    score -= 1;
  }
  if (user.faceShape && style.faceShapes?.includes(user.faceShape)) {
    score += 2;
    const shape = user.faceShape.toLowerCase();
    reasons.push(`Suits ${article(shape)} ${shape} face shape`);
  }
  if (style.ratingCount > 0) {
    score += (style.ratingAvg / 5) * 1.5;
    if (style.ratingAvg >= 4) reasons.push(`Rated ${style.ratingAvg}/5 by customers`);
  }

  let best = null;
  for (const f of features(style)) {
    const a = taste.affinity.get(f);
    if (a === undefined) continue;
    const kind = f.split(":")[0];
    const contribution = a * FEATURE_WEIGHT[kind] * 2;
    score += contribution;
    if (contribution > 0.4 && (!best || contribution > best.c) && kind !== "tex" && kind !== "face") {
      best = { c: contribution, kind, value: f.slice(kind.length + 1) };
    }
  }
  if (best) reasons.unshift(LABEL[best.kind](best.value));

  // Map the open-ended score onto a friendly 0-100 match.
  const match = Math.round(100 / (1 + Math.exp(-(score - 3) / 2)));
  return { score: Math.round(score * 10) / 10, match, reasons: reasons.slice(0, 3) };
}

/** All active styles, scored and sorted best first. */
export async function rankStyles(user, { taste, filter = {} } = {}) {
  taste = taste || (await buildTaste(user));
  const styles = await Hairstyle.find({ active: true, ...filter });
  return {
    taste,
    ranked: styles
      .map((s) => ({ style: s, ...scoreStyle(s, user, taste) }))
      .sort((a, b) => b.score - a.score || a.style.name.localeCompare(b.style.name)),
  };
}

/** Small, stable number from a string, used to rotate daily picks. */
export function dailyHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}
