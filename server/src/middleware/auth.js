import jwt from "jsonwebtoken";
import User from "../models/User.js";
import { env } from "../config/env.js";
import { unauthorized, forbidden } from "../utils/httpError.js";

export const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: "7d" });

async function loadUser(req) {
  const header = req.headers.authorization || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) return null;
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    return await User.findById(payload.sub);
  } catch {
    return null;
  }
}

/** Requires a valid token. Sets req.user to the full user document. */
export async function requireAuth(req, _res, next) {
  const user = await loadUser(req);
  if (!user) return next(unauthorized());
  req.user = user;
  next();
}

/** Sets req.user when a valid token is present, otherwise continues anonymously. */
export async function optionalAuth(req, _res, next) {
  req.user = await loadUser(req);
  next();
}

export function requireAdmin(req, _res, next) {
  if (!req.user) return next(unauthorized());
  if (req.user.role !== "admin") return next(forbidden());
  next();
}
