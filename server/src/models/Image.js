import mongoose from "mongoose";

// Images are stored in MongoDB so the app needs no extra file storage service.
// `key` is a random, unguessable id used in public URLs.
const imageSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    mime: { type: String, required: true },
    data: { type: Buffer, required: true },
    size: Number,
    sha256: { type: String, index: true },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    kind: { type: String, enum: ["selfie", "result", "catalog"], required: true },
    // Selfies are deleted automatically by MongoDB after this date.
    expiresAt: { type: Date, default: null },
  },
  { timestamps: true }
);

imageSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.model("Image", imageSchema);
