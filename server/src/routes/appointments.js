import { Router } from "express";
import { z } from "zod";
import Appointment, { APPOINTMENT_STATUSES } from "../models/Appointment.js";
import Stylist from "../models/Stylist.js";
import Hairstyle from "../models/Hairstyle.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { validate } from "../middleware/validate.js";
import { buildSlots, todayISO } from "../utils/slots.js";
import { badRequest, conflict, forbidden, notFound } from "../utils/httpError.js";

const router = Router();

const populate = (q) =>
  q.populate("stylist", "name").populate("hairstyle", "name priceCents durationMinutes").populate("user", "name email");

const shape = (a) => ({
  id: String(a._id),
  date: a.date,
  time: a.time,
  status: a.status,
  notes: a.notes,
  stylist: a.stylist ? { id: String(a.stylist._id), name: a.stylist.name } : null,
  hairstyle: a.hairstyle ? { id: String(a.hairstyle._id), name: a.hairstyle.name, priceCents: a.hairstyle.priceCents } : null,
  user: a.user?.name ? { id: String(a.user._id), name: a.user.name, email: a.user.email } : undefined,
  createdAt: a.createdAt,
});

const schema = z.object({
  stylist: z.string().min(1, "Choose a stylist"),
  hairstyle: z.string().optional().nullable(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choose a date"),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a time"),
  notes: z.string().trim().max(500).default(""),
});

router.post("/", requireAuth, validate(schema), async (req, res) => {
  const { stylist: stylistId, hairstyle, date, time, notes } = req.body;
  const stylist = await Stylist.findById(stylistId);
  if (!stylist || !stylist.active) throw notFound("Stylist not found");
  if (hairstyle && !(await Hairstyle.exists({ _id: hairstyle, active: true }))) throw notFound("Hairstyle not found");
  if (date < todayISO()) throw badRequest("Choose a date in the future");
  if (!buildSlots(stylist, date).includes(time)) throw badRequest("That time is outside the stylist's working hours");

  try {
    const appt = await Appointment.create({ user: req.user._id, stylist: stylist._id, hairstyle: hairstyle || null, date, time, notes });
    res.status(201).json(shape(await populate(Appointment.findById(appt._id))));
  } catch (e) {
    if (e.code === 11000) throw conflict("That time was just booked. Please pick another slot.");
    throw e;
  }
});

router.get("/mine", requireAuth, async (req, res) => {
  const list = await populate(Appointment.find({ user: req.user._id }).sort({ date: -1, time: -1 }));
  res.json(list.map(shape));
});

router.patch("/:id/cancel", requireAuth, async (req, res) => {
  const a = await Appointment.findById(req.params.id);
  if (!a) throw notFound("Appointment not found");
  if (String(a.user) !== String(req.user._id) && req.user.role !== "admin") throw forbidden();
  if (["cancelled", "completed"].includes(a.status)) throw badRequest(`Appointment is already ${a.status}`);
  a.set({ status: "cancelled", holdsSlot: false });
  await a.save();
  res.json(shape(await populate(Appointment.findById(a._id))));
});

// ----- admin -----
router.get("/", requireAuth, requireAdmin, async (req, res) => {
  const filter = {};
  if (APPOINTMENT_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(req.query.from || ""))) filter.date = { $gte: req.query.from };
  const list = await populate(Appointment.find(filter).sort({ date: 1, time: 1 }).limit(500));
  res.json(list.map(shape));
});

router.patch(
  "/:id/status",
  requireAuth,
  requireAdmin,
  validate(z.object({ status: z.enum(APPOINTMENT_STATUSES) })),
  async (req, res) => {
    const a = await Appointment.findById(req.params.id);
    if (!a) throw notFound("Appointment not found");
    const holdsSlot = req.body.status !== "cancelled";
    try {
      a.set({ status: req.body.status, holdsSlot });
      await a.save();
    } catch (e) {
      if (e.code === 11000) throw conflict("That slot has been booked by someone else since it was cancelled");
      throw e;
    }
    res.json(shape(await populate(Appointment.findById(a._id))));
  }
);

export default router;
