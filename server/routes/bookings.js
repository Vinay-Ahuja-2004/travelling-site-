const express = require("express");
const mongoose = require("mongoose");
const { z } = require("zod");
const Listing = require("../models/Listing");
const Booking = require("../models/Booking");
const { requireAuth, asyncHandler } = require("../middleware/auth");

const router = express.Router();

const CreateBookingSchema = z.object({
  listingId: z.string().min(1),
  quantity: z.number().int().min(1).max(12).default(1),
  passengerName: z.string().min(2).max(80),
  phone: z.string().min(6).max(30),
  notes: z.string().max(400).optional().default(""),
});

// POST /api/bookings/
router.post(
  "/",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = CreateBookingSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const { listingId, quantity, passengerName, phone, notes } = parsed.data;
    const userId = req.user.sub;

    const listing = await Listing.findById(listingId);
    if (!listing) return res.status(404).json({ error: "Listing not found" });
    if ((listing.inventory?.remainingAvailable ?? 0) < quantity) {
      return res.status(409).json({ error: "Not enough availability" });
    }

    // Atomic stock decrement to prevent double booking.
    const updated = await Listing.findOneAndUpdate(
      { _id: listingId, "inventory.remainingAvailable": { $gte: quantity } },
      { $inc: { "inventory.remainingAvailable": -quantity } },
      { new: true }
    );

    if (!updated) return res.status(409).json({ error: "Not enough availability" });

    const bookingId = new mongoose.Types.ObjectId();
    const paidAmount = (listing.price.amount || 0) * quantity;
    const paymentId = `mock_${String(bookingId).slice(-10)}_${Date.now()}`;

    const booking = await Booking.create({
      _id: bookingId,
      userId,
      listingId,
      listingType: listing.type,
      quantity,
      passengerName,
      phone,
      notes,
      status: "confirmed",
      priceSnapshot: {
        amount: listing.price.amount,
        currency: listing.price.currency,
        title: listing.title,
      },
      payment: {
        status: "paid",
        method: "mock",
        paidAmount,
        currency: listing.price.currency,
        paymentId,
      },
    });

    res.json({ booking });
  })
);

// GET /api/bookings/my
router.get(
  "/my",
  requireAuth,
  asyncHandler(async (req, res) => {
    const bookings = await Booking.find({ userId: req.user.sub })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json({ bookings });
  })
);

module.exports = router;
