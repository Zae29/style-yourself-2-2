import mongoose from "mongoose";

const reviewSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    hairstyle: { type: mongoose.Schema.Types.ObjectId, ref: "Hairstyle", default: null },
    stylist: { type: mongoose.Schema.Types.ObjectId, ref: "Stylist", default: null },
    rating: { type: Number, required: true, min: 1, max: 5 },
    comment: { type: String, default: "", maxlength: 1000 },
  },
  { timestamps: true }
);

// One review per user per hairstyle, and per stylist.
reviewSchema.index({ user: 1, hairstyle: 1 }, { unique: true, partialFilterExpression: { hairstyle: { $type: "objectId" } } });
reviewSchema.index({ user: 1, stylist: 1 }, { unique: true, partialFilterExpression: { stylist: { $type: "objectId" } } });

export default mongoose.model("Review", reviewSchema);
