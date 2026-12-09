import mongoose from "mongoose";
import { TEXTURES, FACE_SHAPES } from "./constants.js";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, select: false },
    role: { type: String, enum: ["user", "admin"], default: "user" },
    hairTexture: { type: String, enum: TEXTURES, default: "Straight" },
    faceShape: { type: String, enum: [...FACE_SHAPES, null], default: null },
    favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "Hairstyle" }],
  },
  { timestamps: true }
);

userSchema.methods.toPublic = function () {
  return {
    id: this._id.toString(),
    name: this.name,
    email: this.email,
    role: this.role,
    hairTexture: this.hairTexture,
    faceShape: this.faceShape,
    favorites: this.favorites.map(String),
  };
};

export default mongoose.model("User", userSchema);
