import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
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

const DEFAULT_SITE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../client/dist");

export function createApp() {
  // The built website (client/dist). When it exists, this server hosts the whole app on one address.
  const siteDir = path.resolve(process.env.CLIENT_DIST || DEFAULT_SITE_DIR);
  const siteIndex = path.join(siteDir, "index.html");
  const hasSite = fs.existsSync(siteIndex);

  const app = express();
  app.set("trust proxy", 1); // Render, Railway and most hosts sit behind one proxy
  app.disable("x-powered-by");

  // Images may also be loaded by a website on another origin, so allow cross-origin reads.
  // blob: is needed for photo resizing in the browser before upload.
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" },
      contentSecurityPolicy: { directives: { "img-src": ["'self'", "data:", "blob:"] } },
    })
  );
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

  if (!hasSite) app.get("/", (_req, res) => res.json({ name: "Style Yourself API", status: "ok" }));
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

  app.use("/api", notFoundHandler);

  if (hasSite) {
    // File names under /assets change with every build, so they can be cached for a year.
    app.use("/assets", express.static(path.join(siteDir, "assets"), { immutable: true, maxAge: "1y" }));
    app.use("/assets", notFoundHandler);
    app.use(express.static(siteDir, { index: false, maxAge: "1h" }));
    // Every other page address is a React route: send the app and let it show the page.
    app.use((req, res, next) => {
      if (req.method !== "GET" && req.method !== "HEAD") return next();
      res.set("Cache-Control", "no-cache");
      res.sendFile(siteIndex);
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
