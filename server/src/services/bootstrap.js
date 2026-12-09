import bcrypt from "bcryptjs";
import User from "../models/User.js";
import { env } from "../config/env.js";

/** Create the first admin from ADMIN_EMAIL / ADMIN_PASSWORD if no admin exists yet. */
export async function ensureAdmin() {
  if (!env.adminEmail || !env.adminPassword) return;
  if (await User.exists({ role: "admin" })) return;
  if (env.adminPassword.length < 8) {
    console.warn("[admin] ADMIN_PASSWORD is shorter than 8 characters; admin not created");
    return;
  }
  const email = env.adminEmail.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    existing.role = "admin";
    await existing.save();
    console.log(`[admin] promoted ${email} to admin`);
  } else {
    await User.create({ name: "Admin", email, password: await bcrypt.hash(env.adminPassword, 12), role: "admin" });
    console.log(`[admin] created admin account ${email}`);
  }
}
