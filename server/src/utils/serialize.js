import { imagePath } from "../services/images.js";

/** Convert a document to plain JSON with an `image` URL (uploaded image first, then external URL). */
export function withImage(doc) {
  if (!doc) return doc;
  const o = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  o.id = String(o._id);
  o.image = imagePath(o.imageKey) || o.imageUrl || null;
  delete o.__v;
  return o;
}
