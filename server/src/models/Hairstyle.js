import mongoose from "mongoose";
import { TEXTURES, FACE_SHAPES, CATEGORIES, MAINTENANCE } from "./constants.js";

const hairstyleSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: CATEGORIES, required: true },
    description: { type: String, default: "" },
    // Short phrase the AI model receives, e.g. "short skin fade with a textured crop on top"
    aiPrompt: { type: String, default: "" },
    priceCents: { type: Number, default: 0, min: 0 },
    durationMinutes: { type: Number, default: 30, min: 5 },
    // Daily upkeep. Low and Medium styles are used for "Today's look".
    maintenance: { type: String, enum: MAINTENANCE, default: "Medium" },
    imageKey: { type: String, default: null },
    imageUrl: { type: String, default: null },
    suitableTextures: [{ type: String, enum: TEXTURES }],
    faceShapes: [{ type: String, enum: FACE_SHAPES }],
    stylists: [{ type: mongoose.Schema.Types.ObjectId, ref: "Stylist" }],
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

hairstyleSchema.index({ category: 1, active: 1 });

export default mongoose.model("Hairstyle", hairstyleSchema);
