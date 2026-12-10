// Creates the admin account from ADMIN_EMAIL / ADMIN_PASSWORD and, if the catalog is empty,
// adds starter stylists, hairstyles and products. Safe to run more than once.
import bcrypt from "bcryptjs";
import { env } from "../config/env.js";
import { connectDB, disconnectDB } from "../config/db.js";
import User from "../models/User.js";
import Stylist from "../models/Stylist.js";
import Hairstyle from "../models/Hairstyle.js";
import Product from "../models/Product.js";
import { REFERENCE_CUTS } from "./referenceCuts.js";

if (!env.mongoUri) throw new Error("MONGO_URI is not set");
await connectDB();

if (env.adminEmail && env.adminPassword) {
  if (env.adminPassword.length < 8) throw new Error("ADMIN_PASSWORD must be at least 8 characters");
  const email = env.adminEmail.toLowerCase();
  const existing = await User.findOne({ email });
  if (existing) {
    if (existing.role !== "admin") {
      existing.role = "admin";
      await existing.save();
      console.log(`Promoted ${email} to admin`);
    } else {
      console.log(`Admin ${email} already exists`);
    }
  } else {
    await User.create({ name: "Admin", email, password: await bcrypt.hash(env.adminPassword, 12), role: "admin" });
    console.log(`Created admin ${email}`);
  }
} else {
  console.log("ADMIN_EMAIL / ADMIN_PASSWORD not set; skipping admin account");
}

if ((await Stylist.countDocuments()) === 0) {
  const [maya, andre, lena] = await Stylist.insertMany([
    { name: "Maya Brooks", bio: "Specializes in natural curls, coils and protective styles.", specialties: ["Curly cuts", "Twists", "Braids"] },
    { name: "Andre Cole", bio: "Barber focused on fades, tapers and beard work.", specialties: ["Fades", "Tapers", "Line-ups"], workStart: "10:00", workEnd: "19:00" },
    { name: "Lena Ortiz", bio: "Cuts and color for straight and wavy hair, kids welcome.", specialties: ["Layers", "Bobs", "Kids cuts"], workingDays: [2, 3, 4, 5, 6] },
  ]);

  await Hairstyle.insertMany([
    { name: "Skin Fade with Textured Crop", maintenance: "Medium", category: "Men", description: "Short fade on the sides with a choppy, textured top.", aiPrompt: "short skin fade on the sides with a textured crop on top", priceCents: 3500, durationMinutes: 45, suitableTextures: ["Straight", "Wavy", "Curly"], faceShapes: ["Oval", "Square", "Diamond"], stylists: [andre._id] },
    { name: "Classic Taper", maintenance: "Low", category: "Men", description: "Clean, gradual taper with a neat finish around the ears and neckline.", aiPrompt: "classic low taper haircut, short and neat", priceCents: 3000, durationMinutes: 30, suitableTextures: ["Straight", "Wavy", "Curly", "Coily"], faceShapes: ["Oval", "Round", "Square", "Oblong"], stylists: [andre._id] },
    { name: "Twist Out", maintenance: "Medium", category: "Women", description: "Defined, voluminous twist-out for natural hair.", aiPrompt: "defined voluminous twist-out on natural hair", priceCents: 6000, durationMinutes: 90, suitableTextures: ["Curly", "Coily"], faceShapes: ["Oval", "Heart", "Oblong"], stylists: [maya._id] },
    { name: "Long Layers", maintenance: "Medium", category: "Women", description: "Face-framing long layers with movement.", aiPrompt: "long face-framing layered haircut with soft movement", priceCents: 5500, durationMinutes: 60, suitableTextures: ["Straight", "Wavy"], faceShapes: ["Round", "Square", "Heart"], stylists: [lena._id] },
    { name: "Curly Shag", maintenance: "Low", category: "Adults", description: "Layered shag cut that shows off natural curl pattern.", aiPrompt: "layered curly shag haircut with curtain bangs", priceCents: 6500, durationMinutes: 75, suitableTextures: ["Wavy", "Curly"], faceShapes: ["Oval", "Oblong", "Diamond"], stylists: [maya._id, lena._id] },
    { name: "Box Braids", maintenance: "Low", category: "Adults", description: "Medium box braids, shoulder to mid-back length.", aiPrompt: "medium-size box braids reaching mid-back", priceCents: 15000, durationMinutes: 240, suitableTextures: ["Curly", "Coily"], faceShapes: ["Oval", "Round", "Heart", "Square"], stylists: [maya._id] },
    { name: "Kids Bowl Cut", maintenance: "Low", category: "Kids", description: "Easy, even-length cut for kids.", aiPrompt: "neat modern bowl cut for a child", priceCents: 2000, durationMinutes: 20, suitableTextures: ["Straight", "Wavy"], faceShapes: ["Oval", "Round"], stylists: [lena._id] },
    { name: "Kids High Top Fade", maintenance: "Medium", category: "Kids", description: "Fun high top with a clean fade.", aiPrompt: "kids high top fade with a clean shape", priceCents: 2500, durationMinutes: 30, suitableTextures: ["Coily", "Curly"], faceShapes: ["Oval", "Round", "Oblong"], stylists: [andre._id] },
  ]);
  console.log("Added starter stylists and hairstyles (add photos from the admin dashboard)");
}

// Barbershop reference cuts: added if missing (matched by name), never overwriting admin edits.
{
  const barber = await Stylist.findOne({ name: "Andre Cole" });
  let added = 0;
  for (const cut of REFERENCE_CUTS) {
    const r = await Hairstyle.updateOne(
      { name: cut.name },
      { $setOnInsert: { ...cut, stylists: barber ? [barber._id] : [] } },
      { upsert: true }
    );
    added += r.upsertedCount;
  }
  console.log(`Reference cuts: ${added} added, ${REFERENCE_CUTS.length - added} already there`);
}

if ((await Product.countDocuments()) === 0) {
  await Product.insertMany([
    { name: "Hydrating Curl Cream", description: "Leave-in cream for defined, soft curls.", priceCents: 1999, stock: 40 },
    { name: "Sea Salt Texture Spray", description: "Light hold and matte texture.", priceCents: 1599, stock: 35 },
    { name: "Wide-Tooth Detangling Comb", description: "Gentle on curls and coils.", priceCents: 899, stock: 60 },
    { name: "Matte Styling Clay", description: "Strong hold with a natural finish.", priceCents: 2199, stock: 25 },
  ]);
  console.log("Added starter products");
}

await disconnectDB();
console.log("Seed finished");
