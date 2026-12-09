import { Router } from "express";
import { z } from "zod";
import Stylist from "../models/Stylist.js";
import Hairstyle from "../models/Hairstyle.js";
import Appointment from "../models/Appointment.js";
import { requireAuth, requireAdmin, optionalAuth } from "../middleware/auth.js";
import { validate, validatePartial } from "../middleware/validate.js";
import { withImage } from "../utils/serialize.js";
import { buildSlots, todayISO } from "../utils/slots.js";
import { badRequest, notFound } from "../utils/httpError.js";

const router = Router();
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm");

router.get("/", optionalAuth, async (req, res) => {
  const filter = req.query.all === "true" && req.user?.role === "admin" ? {} : { active: true };
  const list = await Stylist.find(filter).sort({ name: 1 });
  res.json(list.map(withImage));
});

router.get("/:id", async (req, res) => {
  const s = await Stylist.findById(req.params.id);
  if (!s || !s.active) throw notFound("Stylist not found");
  const styles = await Hairstyle.find({ stylists: s._id, active: true }).sort({ name: 1 });
  res.json({ ...withImage(s), hairstyles: styles.map(withImage) });
});

router.get("/:id/availability", async (req, res) => {
  const date = String(req.query.date || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw badRequest("date must be YYYY-MM-DD");
  const s = await Stylist.findById(req.params.id);
  if (!s || !s.active) throw notFound("Stylist not found");
  if (date < todayISO()) return res.json({ date, slots: [] });
  const taken = await Appointment.find({ stylist: s._id, date, holdsSlot: true }).select("time");
  const takenSet = new Set(taken.map((a) => a.time));
  const slots = buildSlots(s, date).map((time) => ({ time, available: !takenSet.has(time) }));
  res.json({ date, slots });
});

const schema = z
  .object({
    name: z.string().trim().min(1).max(80),
    bio: z.string().max(2000).default(""),
    specialties: z.array(z.string().trim().max(60)).default([]),
    imageKey: z.string().nullable().optional(),
    workingDays: z.array(z.number().int().min(0).max(6)).default([1, 2, 3, 4, 5, 6]),
    workStart: hhmm.default("09:00"),
    workEnd: hhmm.default("18:00"),
    slotMinutes: z.coerce.number().int().min(15).max(240).default(30),
    active: z.boolean().default(true),
  });

const checkHours = (b) => {
  if (b.workStart && b.workEnd && b.workStart >= b.workEnd) throw badRequest("workEnd must be after workStart");
};

router.post("/", requireAuth, requireAdmin, validate(schema), async (req, res) => {
  checkHours(req.body);
  res.status(201).json(withImage(await Stylist.create(req.body)));
});

router.put("/:id", requireAuth, requireAdmin, validatePartial(schema), async (req, res) => {
  checkHours(req.body);
  const s = await Stylist.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!s) throw notFound("Stylist not found");
  res.json(withImage(s));
});

router.delete("/:id", requireAuth, requireAdmin, async (req, res) => {
  const s = await Stylist.findByIdAndUpdate(req.params.id, { active: false });
  if (!s) throw notFound("Stylist not found");
  res.json({ message: "Stylist hidden" });
});

export default router;
