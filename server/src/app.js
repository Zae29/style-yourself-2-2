import express from "express";
import cors from "cors";
import helmet from "helmet";
import mongoose from "mongoose";
import { env } from "./config/env.js";
import { apiLimiter } from "./middleware/rateLimits.js";
import { errorHandler, notFoundHandler } from "./middleware/error.js";
import { stripeWebhook } from "./routes/webhook.js";
import authRoutes from "./routes/auth.js";
import imageRoutes from "./routes/images.js";
import hairstyleRoutes from "./routes/hairstyles.js";
import stylistRoutes from "./routes/stylists.js";
import reviewRoutes from "./routes/reviews.js";
import appointmentRoutes from "./routes/appointments.js";
import productRoutes from "./routes/products.js";
import checkoutRoutes from "./routes/checkout.js";
import aiRoutes from "./routes/ai.js";
import galleryRoutes from "./routes/gallery.js";
import recommendationRoutes from "./routes/recommendations.js";
import adminRoutes from "./routes/admin.js";
import discoverRoutes from "./routes/discover.js";

export function createApp() {
  const app = express();
  app.set("trust proxy", 1); // Render, Railway and most hosts sit behind one proxy
  app.disable("x-powered-by");

  // Images are loaded by the frontend from another origin, so allow cross-origin reads.
  app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
  app.use(
    cors({
      origin(origin, cb) {
        if (!origin || env.corsOrigins.includes(origin)) return cb(null, true);
        cb(null, false);
      },
    })
  );

  // Stripe needs the raw body, so this route comes before express.json().
  app.post("/api/stripe/webhook", express.raw({ type: "application/json" }), stripeWebhook);

  app.use(express.json({ limit: "8mb" }));

  app.get("/", (_req, res) => res.json({ name: "Style Yourself API", status: "ok" }));
  app.get("/api/health", (_req, res) => {
    const db = mongoose.connection.readyState === 1;
    res.status(db ? 200 : 503).json({ status: db ? "ok" : "degraded", database: db ? "connected" : "disconnected" });
  });

  app.use("/api", apiLimiter);
  app.use("/api/auth", authRoutes);
  app.use("/api/images", imageRoutes);
  app.use("/api/hairstyles", hairstyleRoutes);
  app.use("/api/stylists", stylistRoutes);
  app.use("/api/reviews", reviewRoutes);
  app.use("/api/appointments", appointmentRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/checkout", checkoutRoutes);
  app.use("/api/ai", aiRoutes);
  app.use("/api/gallery", galleryRoutes);
  app.use("/api/recommendations", recommendationRoutes);
  app.use("/api/admin", adminRoutes);
  app.use("/api/discover", discoverRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
