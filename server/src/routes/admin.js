import { Router } from "express";
import User from "../models/User.js";
import Appointment from "../models/Appointment.js";
import Order from "../models/Order.js";
import GalleryPost from "../models/GalleryPost.js";
import AiJob from "../models/AiJob.js";
import { requireAuth, requireAdmin } from "../middleware/auth.js";
import { todayISO } from "../utils/slots.js";

const router = Router();

router.get("/stats", requireAuth, requireAdmin, async (_req, res) => {
  const [users, upcoming, pendingAppointments, paid, pendingPosts, jobsDone, jobsFailed, avgTime] = await Promise.all([
    User.countDocuments(),
    Appointment.countDocuments({ date: { $gte: todayISO() }, holdsSlot: true }),
    Appointment.countDocuments({ status: "pending" }),
    Order.aggregate([{ $match: { status: "paid" } }, { $group: { _id: null, total: { $sum: "$amountTotal" }, count: { $sum: 1 } } }]),
    GalleryPost.countDocuments({ status: "pending" }),
    AiJob.countDocuments({ status: "done" }),
    AiJob.countDocuments({ status: "failed" }),
    AiJob.aggregate([
      { $match: { status: "done", startedAt: { $ne: null }, finishedAt: { $ne: null } } },
      { $sort: { createdAt: -1 } },
      { $limit: 200 },
      { $group: { _id: null, ms: { $avg: { $subtract: ["$finishedAt", "$startedAt"] } } } },
    ]),
  ]);
  res.json({
    users,
    upcomingAppointments: upcoming,
    pendingAppointments,
    revenueCents: paid[0]?.total || 0,
    paidOrders: paid[0]?.count || 0,
    pendingGalleryPosts: pendingPosts,
    aiJobsDone: jobsDone,
    aiJobsFailed: jobsFailed,
    aiAvgSeconds: avgTime[0] ? Math.round(avgTime[0].ms / 100) / 10 : null,
  });
});

export default router;
