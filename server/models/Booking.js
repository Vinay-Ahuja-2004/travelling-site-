const mongoose = require("mongoose");

const BookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    listingId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
    listingType: { type: String, enum: ["flight", "train", "bus", "hotel", "destination"], required: true },
    quantity: { type: Number, required: true, min: 1 },
    passengerName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    notes: { type: String, default: "" },
    status: { type: String, enum: ["confirmed", "cancelled", "pending"], default: "confirmed", index: true },
    priceSnapshot: {
      amount: { type: Number, required: true },
      currency: { type: String, default: "INR" },
      title: { type: String, default: "" },
    },
    payment: {
      status: { type: String, enum: ["paid", "failed", "refunded"], default: "paid" },
      method: { type: String, default: "mock" },
      paidAmount: { type: Number, default: 0 },
      currency: { type: String, default: "INR" },
      paymentId: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

const Booking = mongoose.model("Booking", BookingSchema);
module.exports = Booking;
