import mongoose from "mongoose";

// One row per customer per hairstyle: their latest swipe on it.
const swipeSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    hairstyle: { type: mongoose.Schema.Types.ObjectId, ref: "Hairstyle", required: true },
    action: { type: String, enum: ["like", "pass"], required: true },
  },
  { timestamps: true }
);

swipeSchema.index({ user: 1, hairstyle: 1 }, { unique: true });

export default mongoose.model("Swipe", swipeSchema);
