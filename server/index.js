const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const mongoose = require("mongoose");
const morgan = require("morgan");
const dotenv = require("dotenv");
const cookieParser = require("cookie-parser");

dotenv.config();

const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:5173";

const app = express();
app.use(helmet());
app.use(
  cors({
    origin: FRONTEND_URL === "*" ? "*" : [FRONTEND_URL, "http://localhost:5173", "http://127.0.0.1:5173"],
    credentials: false,
  })
);
app.use(morgan("dev"));
app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());

const PORT = process.env.PORT || 5000;
const MONGO_URI = process.env.MONGO_URI;

if (!MONGO_URI) {
  throw new Error("Missing MONGO_URI in environment.");
}

mongoose.set("strictQuery", true);

// -----------------------------
// Database Connection Setup
// -----------------------------
let cachedConnection = null;

async function connectDb() {
  if (cachedConnection && mongoose.connection.readyState === 1) {
    return cachedConnection;
  }
  // eslint-disable-next-line no-console
  console.log("Connecting to MongoDB...");
  cachedConnection = await mongoose.connect(MONGO_URI);
  return cachedConnection;
}

// Middleware to ensure DB is connected on serverless requests (Vercel)
app.use(async (req, res, next) => {
  try {
    await connectDb();
    next();
  } catch (err) {
    // eslint-disable-next-line no-console
    console.error("Database connection middleware error:", err);
    res.status(500).json({ error: "Database connection failed" });
  }
});

// -----------------------------
// Routes Registration
// -----------------------------
const authRouter = require("./routes/auth");
const listingsRouter = require("./routes/listings");
const bookingsRouter = require("./routes/bookings");
const adminRouter = require("./routes/admin");

app.use("/api/auth", authRouter);
app.use("/api", listingsRouter);
app.use("/api/bookings", bookingsRouter);
app.use("/api/admin", adminRouter);

// Health & Info endpoints
app.get("/api/health", (req, res) => res.json({ ok: true }));

app.get("/", (req, res) => {
  res.json({
    message: "Trip Planner API",
    version: "1.0.0",
    endpoints: {
      auth: "/api/auth/*",
      search: "/api/search",
      listings: "/api/listings/*",
      bookings: "/api/bookings/*",
      admin: "/api/admin/*",
      health: "/api/health"
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  // eslint-disable-next-line no-console
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
});

// -----------------------------
// Boot / Listen (local only)
// -----------------------------
async function start() {
  try {
    await connectDb();
    // eslint-disable-next-line no-console
    console.log("Database connected successfully");
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Server listening on http://localhost:${PORT}`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Failed to start server:", error);
    process.exit(1);
  }
}

if (!process.env.VERCEL) {
  start().catch((e) => {
    // eslint-disable-next-line no-console
    console.error("Failed to start server:", e);
    process.exit(1);
  });
}

module.exports = app;
