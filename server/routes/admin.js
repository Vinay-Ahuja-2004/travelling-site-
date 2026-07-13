const express = require("express");
const { z } = require("zod");
const Listing = require("../models/Listing");
const { requireAuth, requireRole, asyncHandler } = require("../middleware/auth");

const router = express.Router();

const ListingCreateSchema = z.object({
  type: z.enum(["flight", "train", "bus", "hotel", "destination"]),
  title: z.string().min(2).max(120),
  description: z.string().max(1200).optional().default(""),
  images: z.array(z.string()).optional().default([]),
  meta: z.record(z.any()).optional().default({}),
  inventory: z
    .object({
      totalAvailable: z.number().int().min(0).default(0),
      remainingAvailable: z.number().int().min(0).optional(),
    })
    .optional()
    .default({ totalAvailable: 0, remainingAvailable: 0 }),
  price: z.object({ amount: z.number().min(0), currency: z.string().default("INR") }).default({ amount: 0, currency: "INR" }),
  rating: z.number().min(0).max(5).optional(),
});

const ListingUpdateSchema = ListingCreateSchema.partial().extend({
  type: ListingCreateSchema.shape.type.optional(),
});

// GET /api/admin/listings
router.get(
  "/listings",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const listings = await Listing.find({}).sort({ createdAt: -1 }).limit(200);
    res.json({ listings });
  })
);

// POST /api/admin/listings
router.post(
  "/listings",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const parsed = ListingCreateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const input = parsed.data;

    const inventory = input.inventory || {};
    const totalAvailable = inventory.totalAvailable ?? 0;
    const remainingAvailable = inventory.remainingAvailable ?? totalAvailable;

    const listing = await Listing.create({
      type: input.type,
      title: input.title,
      description: input.description,
      images: input.images,
      meta: input.meta,
      inventory: { totalAvailable, remainingAvailable },
      price: input.price,
      rating: input.rating ?? 4.3,
    });
    res.json({ listing });
  })
);

// PUT /api/admin/listings/:id
router.put(
  "/listings/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const parsed = ListingUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const input = parsed.data;

    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ error: "Not found" });

    if (input.type) listing.type = input.type;
    if (input.title !== undefined) listing.title = input.title;
    if (input.description !== undefined) listing.description = input.description;
    if (input.images !== undefined) listing.images = input.images;
    if (input.meta !== undefined) listing.meta = input.meta;
    if (input.price !== undefined) listing.price = input.price;
    if (input.rating !== undefined) listing.rating = input.rating;
    if (input.inventory !== undefined) {
      const inv = input.inventory;
      listing.inventory = {
        totalAvailable: inv.totalAvailable ?? listing.inventory.totalAvailable,
        remainingAvailable:
          inv.remainingAvailable ?? inv.totalAvailable ?? listing.inventory.remainingAvailable,
      };
    }

    await listing.save();
    res.json({ listing });
  })
);

// DELETE /api/admin/listings/:id
router.delete(
  "/listings/:id",
  requireAuth,
  requireRole("admin"),
  asyncHandler(async (req, res) => {
    const listing = await Listing.findByIdAndDelete(req.params.id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    res.json({ ok: true });
  })
);

module.exports = router;
