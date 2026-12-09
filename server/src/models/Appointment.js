import mongoose from "mongoose";

export const APPOINTMENT_STATUSES = ["pending", "confirmed", "completed", "cancelled"];

const appointmentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    stylist: { type: mongoose.Schema.Types.ObjectId, ref: "Stylist", required: true },
    hairstyle: { type: mongoose.Schema.Types.ObjectId, ref: "Hairstyle", default: null },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    time: { type: String, required: true, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
    notes: { type: String, default: "", maxlength: 500 },
    status: { type: String, enum: APPOINTMENT_STATUSES, default: "pending" },
    // true while the slot is taken; false once cancelled. Used by the unique index below.
    holdsSlot: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Two active bookings can never share the same stylist, date and time.
appointmentSchema.index(
  { stylist: 1, date: 1, time: 1 },
  { unique: true, partialFilterExpression: { holdsSlot: true } }
);

export default mongoose.model("Appointment", appointmentSchema);
