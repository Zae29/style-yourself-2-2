import mongoose from "mongoose";
import { TEXTURES } from "./constants.js";

const aiJobSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["preview", "look", "angles"], required: true },
    hairstyle: { type: mongoose.Schema.Types.ObjectId, ref: "Hairstyle", required: true },
    hairTexture: { type: String, enum: TEXTURES, required: true },
    // Optional accessories. null = not added. Used by "look" jobs and by 360° views of a look.
    eyewear: { type: String, default: null },
    outfit: { type: String, default: null },
    selfieKey: { type: String, required: true },
    selfieHash: { type: String, required: true },
    status: { type: String, enum: ["queued", "processing", "done", "failed"], default: "queued" },
    results: [{ key: String, label: String }],
    provider: { type: String, default: null },
    error: { type: String, default: null },
    startedAt: Date,
    finishedAt: Date,
  },
  { timestamps: true }
);

aiJobSchema.index({ user: 1, selfieHash: 1, hairstyle: 1, hairTexture: 1, eyewear: 1, outfit: 1, type: 1, status: 1 });

export default mongoose.model("AiJob", aiJobSchema);
