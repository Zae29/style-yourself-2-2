import { badRequest } from "./httpError.js";

const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);

/** Parse a base64 data URL into { mime, buffer }. Rejects non-images and oversized files. */
export function parseImageDataUrl(dataUrl, maxBytes = 5 * 1024 * 1024) {
  if (typeof dataUrl !== "string") throw badRequest("Image is required");
  const match = /^data:([a-z]+\/[a-z0-9.+-]+);base64,([A-Za-z0-9+/=\s]+)$/i.exec(dataUrl);
  if (!match) throw badRequest("Image must be a base64 data URL");
  const mime = match[1].toLowerCase();
  if (!ALLOWED.has(mime)) throw badRequest("Image must be JPEG, PNG or WebP");
  const buffer = Buffer.from(match[2], "base64");
  if (buffer.length === 0) throw badRequest("Image is empty");
  if (buffer.length > maxBytes) throw badRequest(`Image is larger than ${Math.round(maxBytes / 1024 / 1024)} MB`);
  if (!looksLikeImage(buffer, mime)) throw badRequest("File content does not match its image type");
  return { mime, buffer };
}

function looksLikeImage(buf, mime) {
  if (mime === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8;
  if (mime === "image/png") return buf.subarray(0, 4).toString("hex") === "89504e47";
  if (mime === "image/webp") return buf.subarray(0, 4).toString() === "RIFF" && buf.subarray(8, 12).toString() === "WEBP";
  return false;
}

export const toDataUrl = (mime, buffer) => `data:${mime};base64,${buffer.toString("base64")}`;
