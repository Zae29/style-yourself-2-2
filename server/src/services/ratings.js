import mongoose from "mongoose";
import Review from "../models/Review.js";
import Hairstyle from "../models/Hairstyle.js";
import Stylist from "../models/Stylist.js";

/** Recalculate ratingAvg / ratingCount for a hairstyle or stylist after a review changes. */
export async function refreshRating(field, id) {
  if (!id) return;
  const [agg] = await Review.aggregate([
    { $match: { [field]: new mongoose.Types.ObjectId(String(id)) } },
    { $group: { _id: null, avg: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  const Model = field === "hairstyle" ? Hairstyle : Stylist;
  await Model.updateOne(
    { _id: id },
    { ratingAvg: agg ? Math.round(agg.avg * 10) / 10 : 0, ratingCount: agg ? agg.count : 0 }
  );
}
