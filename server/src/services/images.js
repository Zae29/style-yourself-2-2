import crypto from "node:crypto";
import Image from "../models/Image.js";

export const sha256 = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const newKey = () => crypto.randomBytes(16).toString("hex");

const SELFIE_TTL_MS = 24 * 60 * 60 * 1000;

export async function saveImage({ buffer, mime, kind, owner = null }) {
  const doc = await Image.create({
    key: newKey(),
    mime,
    data: buffer,
    size: buffer.length,
    sha256: sha256(buffer),
    owner,
    kind,
    expiresAt: kind === "selfie" ? new Date(Date.now() + SELFIE_TTL_MS) : null,
  });
  return doc;
}

export const getImage = (key) => Image.findOne({ key });

/** Public URL path for an image key (the client prefixes the API origin). */
export const imagePath = (key) => (key ? `/api/images/${key}` : null);
