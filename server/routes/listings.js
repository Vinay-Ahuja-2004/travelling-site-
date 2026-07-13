const express = require("express");
const Listing = require("../models/Listing");
const { asyncHandler } = require("../middleware/auth");
const { normalizeStr, fuzzyMatch, dateMatches } = require("../utils/helpers");

const router = express.Router();

// GET /api/listings/:id
router.get(
  "/listings/:id",
  asyncHandler(async (req, res) => {
    const listing = await Listing.findById(req.params.id);
    if (!listing) return res.status(404).json({ error: "Not found" });
    res.json({ listing });
  })
);

// GET /api/search
router.get(
  "/search",
  asyncHandler(async (req, res) => {
    const type = String(req.query.type || "").trim();
    if (!type) return res.status(400).json({ error: "Missing query: type" });

    const allowed = ["flight", "train", "bus", "hotel", "destination"];
    if (!allowed.includes(type)) return res.status(400).json({ error: "Invalid type" });

    const q = normalizeStr(req.query.q);
    const from = normalizeStr(req.query.from);
    const to = normalizeStr(req.query.to);
    const date = req.query.date ? String(req.query.date) : "";

    const base = { type, "inventory.remainingAvailable": { $gt: 0 } };
    const candidatesQuery = { ...base };
    if (q) {
      const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      candidatesQuery.$or = [{ title: rx }, { description: rx }];
    }

    const candidates = await Listing.find(candidatesQuery)
      .sort({ "price.amount": 1, rating: -1 })
      .limit(80);

    const filtered = candidates.filter((l) => {
      const meta = l.meta || {};
      if (type === "flight" || type === "train" || type === "bus") {
        if (from && !fuzzyMatch(from, normalizeStr(meta.from))) return false;
        if (to && !fuzzyMatch(to, normalizeStr(meta.to))) return false;
        if (date) return dateMatches(meta.departDate, date);
      }
      if (type === "hotel") {
        if (from && !fuzzyMatch(from, normalizeStr(meta.location))) return false;
        if (date) return dateMatches(meta.checkInDate, date);
      }
      if (type === "destination") {
        if (from && !fuzzyMatch(from, normalizeStr(meta.destinationCity))) return false;
        if (date) return dateMatches(meta.travelStartDate, date);
      }
      return true;
    });

    res.json({ results: filtered });
  })
);

module.exports = router;
