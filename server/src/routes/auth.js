import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import User from "../models/User.js";
import Hairstyle from "../models/Hairstyle.js";
import { TEXTURES, FACE_SHAPES } from "../models/constants.js";
import { validate } from "../middleware/validate.js";
import { requireAuth, signToken } from "../middleware/auth.js";
import { authLimiter } from "../middleware/rateLimits.js";
import { conflict, notFound, unauthorized } from "../utils/httpError.js";

const router = Router();

const registerSchema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  hairTexture: z.enum(TEXTURES).default("Straight"),
  faceShape: z.enum(FACE_SHAPES).nullable().optional(),
});

router.post("/register", authLimiter, validate(registerSchema), async (req, res) => {
  const { name, email, password, hairTexture, faceShape } = req.body;
  if (await User.exists({ email })) throw conflict("An account with that email already exists");
  const user = await User.create({
    name,
    email,
    password: await bcrypt.hash(password, 12),
    hairTexture,
    faceShape: faceShape ?? null,
  });
  res.status(201).json({ token: signToken(user), user: user.toPublic() });
});

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

router.post("/login", authLimiter, validate(loginSchema), async (req, res) => {
  const user = await User.findOne({ email: req.body.email }).select("+password");
  // Same message for unknown email and wrong password, so accounts cannot be probed.
  if (!user || !(await bcrypt.compare(req.body.password, user.password))) {
    throw unauthorized("Email or password is incorrect");
  }
  res.json({ token: signToken(user), user: user.toPublic() });
});

router.get("/me", requireAuth, (req, res) => res.json({ user: req.user.toPublic() }));

const profileSchema = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  hairTexture: z.enum(TEXTURES).optional(),
  faceShape: z.enum(FACE_SHAPES).nullable().optional(),
});

router.patch("/me", requireAuth, validate(profileSchema), async (req, res) => {
  req.user.set(req.body);
  await req.user.save();
  res.json({ user: req.user.toPublic() });
});

router.post("/me/favorites/:hairstyleId", requireAuth, async (req, res) => {
  const id = req.params.hairstyleId;
  const has = req.user.favorites.some((f) => String(f) === id);
  if (!has && !(await Hairstyle.exists({ _id: id }))) throw notFound("Hairstyle not found");
  if (has) req.user.favorites.pull(id);
  else req.user.favorites.addToSet(id);
  await req.user.save();
  res.json({ user: req.user.toPublic(), favorited: !has });
});

export default router;
