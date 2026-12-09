import { rateLimit } from "express-rate-limit";
import { env } from "../config/env.js";

const make = (windowMs, limit) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    skip: () => env.isTest,
    message: { message: "Too many requests, please slow down and try again shortly." },
  });

export const apiLimiter = make(60 * 1000, 300);
export const authLimiter = make(15 * 60 * 1000, 30);
export const aiLimiter = make(60 * 1000, 8);
