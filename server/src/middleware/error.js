import mongoose from "mongoose";
import { HttpError } from "../utils/httpError.js";
import { env } from "../config/env.js";

export function notFoundHandler(req, res) {
  res.status(404).json({ message: `No route for ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message, details: err.details });
  }
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ message: `Invalid ${err.path}` });
  }
  if (err instanceof mongoose.Error.ValidationError) {
    const first = Object.values(err.errors)[0];
    return res.status(400).json({ message: first?.message || "Invalid data" });
  }
  if (err?.code === 11000) {
    return res.status(409).json({ message: "That record already exists" });
  }
  if (err?.type === "entity.too.large") {
    return res.status(413).json({ message: "Upload is too large" });
  }
  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Request body is not valid JSON" });
  }
  if (!env.isTest) console.error(err);
  res.status(500).json({ message: env.isProd ? "Something went wrong" : err.message });
}
