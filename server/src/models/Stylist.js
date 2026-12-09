import mongoose from "mongoose";

const time = { type: String, match: /^([01]\d|2[0-3]):[0-5]\d$/ };

const stylistSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    bio: { type: String, default: "" },
    specialties: [String],
    imageKey: { type: String, default: null },
    workingDays: { type: [Number], default: [1, 2, 3, 4, 5, 6] }, // 0 = Sunday
    workStart: { ...time, default: "09:00" },
    workEnd: { ...time, default: "18:00" },
    slotMinutes: { type: Number, default: 30, min: 15, max: 240 },
    active: { type: Boolean, default: true },
    ratingAvg: { type: Number, default: 0 },
    ratingCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export default mongoose.model("Stylist", stylistSchema);
