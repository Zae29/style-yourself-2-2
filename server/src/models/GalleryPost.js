import mongoose from "mongoose";

const galleryPostSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "AiJob", required: true, unique: true },
    imageKey: { type: String, required: true },
    hairstyle: { type: mongoose.Schema.Types.ObjectId, ref: "Hairstyle" },
    caption: { type: String, default: "", maxlength: 280 },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "pending" },
  },
  { timestamps: true }
);

export default mongoose.model("GalleryPost", galleryPostSchema);
