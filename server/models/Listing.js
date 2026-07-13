const mongoose = require("mongoose");

const ListingSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ["flight", "train", "bus", "hotel", "destination"],
      required: true,
      index: true,
    },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: "" },
    images: { type: [String], default: [] },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
    inventory: {
      totalAvailable: { type: Number, default: 0 },
      remainingAvailable: { type: Number, default: 0, index: true },
    },
    price: {
      amount: { type: Number, required: true, min: 0 },
      currency: { type: String, default: "INR" },
    },
    rating: { type: Number, default: 4.3 },
    provider: { type: String, default: "TripPlanner Demo" },
  },
  { timestamps: true }
);

const Listing = mongoose.model("Listing", ListingSchema);
module.exports = Listing;
