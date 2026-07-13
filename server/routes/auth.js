const express = require("express");
const bcrypt = require("bcryptjs");
const { z } = require("zod");
const User = require("../models/User");
const Otp = require("../models/Otp");
const { requireAuth, asyncHandler } = require("../middleware/auth");
const { signToken, toPublicUser, sendEmail } = require("../utils/helpers");

const router = express.Router();

const RegisterSchema = z.object({
  name: z.string().min(2).max(60),
  email: z.string().email(),
  password: z.string().min(6).max(72),
  otp: z.string().length(6),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).max(72),
});

const OtpSendSchema = z.object({
  email: z.string().email(),
});

const LoginOtpVerifySchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
});

const ResetPasswordSchema = z.object({
  email: z.string().email(),
  otp: z.string().length(6),
  newPassword: z.string().min(6).max(72),
});

const ProfileUpdateSchema = z.object({
  name: z.string().min(2).optional(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(6).max(72).optional(),
});

// POST /api/auth/register
router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const parsed = RegisterSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });

    const { name, email, password, otp } = parsed.data;
    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ error: "Email already registered. Please login to continue." });
    }

    const validOtp = await Otp.findOne({
      email: email.toLowerCase(),
      otp: otp.trim(),
      expiresAt: { $gte: new Date() },
    });

    if (!validOtp) {
      return res.status(400).json({ error: "Invalid or expired verification code." });
    }

    await Otp.deleteMany({ email: email.toLowerCase() });

    const passwordHash = await bcrypt.hash(password, 10);
    const adminEmail = process.env.ADMIN_EMAIL || "vinayahuja24238@gmail.com";
    const role = (email.toLowerCase().trim() === adminEmail.toLowerCase().trim() || email.toLowerCase().trim() === "admin@example.com") ? "admin" : "user";
    const user = await User.create({ name, email: email.toLowerCase(), passwordHash, role });
    const token = signToken(user);
    res.json({ token, user: toPublicUser(user) });
  })
);

// POST /api/auth/login
router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const parsed = LoginSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { email, password } = parsed.data;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) return res.status(401).json({ error: "Invalid credentials" });

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) return res.status(401).json({ error: "Invalid credentials" });

    const token = signToken(user);
    res.json({ token, user: toPublicUser(user) });
  })
);

// POST /api/auth/login-otp-send
router.post(
  "/login-otp-send",
  asyncHandler(async (req, res) => {
    const parsed = OtpSendSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { email } = parsed.data;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ error: "No account found with this email. Please register first." });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.create({ email: email.toLowerCase(), otp, expiresAt });

    console.log("\n========================================================");
    console.log(`🔑 [OTP VERIFICATION] Login Code for ${email}: ${otp}`);
    console.log("========================================================\n");

    const emailHtml = `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #1e3a8a; margin: 0;">TripPlanner</h2>
          <p style="color: #64748b; margin: 4px 0 0; font-size: 0.9rem;">India's Leading Travel Booking Platform</p>
        </div>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 20px;" />
        <p style="color: #334155; line-height: 1.6; font-size: 1rem;">Hello,</p>
        <p style="color: #334155; line-height: 1.6; font-size: 1rem;">Use the passwordless verification code below to sign in to your TripPlanner account:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 2rem; font-weight: 800; color: #10b981; letter-spacing: 4px; padding: 12px 24px; background: #ecfdf5; border-radius: 8px; border: 1px dashed #a7f3d0; display: inline-block;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 0.85rem; line-height: 1.6;">This code is valid for 5 minutes. If you did not request this sign-in, please ignore this email.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 0.8rem; text-align: center; margin: 0;">© 2026 TripPlanner. All rights reserved.</p>
      </div>
    `;

    try {
      await sendEmail({
        to: email,
        subject: `${otp} is your TripPlanner login verification code`,
        text: `Your TripPlanner passwordless sign-in code is ${otp}. It expires in 5 minutes.`,
        html: emailHtml
      });
    } catch (err) {
      console.error("Nodemailer failed to deliver login OTP email:", err);
    }

    res.json({ success: true, message: "Login verification code sent to your email" });
  })
);

// POST /api/auth/login-otp-verify
router.post(
  "/login-otp-verify",
  asyncHandler(async (req, res) => {
    const parsed = LoginOtpVerifySchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { email, otp } = parsed.data;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ error: "No account found with this email." });
    }

    const validOtp = await Otp.findOne({
      email: email.toLowerCase(),
      otp: otp.trim(),
      expiresAt: { $gte: new Date() }
    });

    if (!validOtp) {
      return res.status(400).json({ error: "Invalid or expired login code." });
    }

    await Otp.deleteMany({ email: email.toLowerCase() });

    const token = signToken(user);
    res.json({ token, user: toPublicUser(user) });
  })
);

// POST /api/auth/register-otp-send
router.post(
  "/register-otp-send",
  asyncHandler(async (req, res) => {
    const parsed = OtpSendSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { email } = parsed.data;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (exists) {
      return res.status(409).json({ error: "Email already registered. Please login to continue." });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.create({ email: email.toLowerCase(), otp, expiresAt });

    console.log("\n========================================================");
    console.log(`🔑 [OTP VERIFICATION] Registration Code for ${email}: ${otp}`);
    console.log("========================================================\n");

    const emailHtml = `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #1e3a8a; margin: 0;">TripPlanner</h2>
          <p style="color: #64748b; margin: 4px 0 0; font-size: 0.9rem;">India's Leading Travel Booking Platform</p>
        </div>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 20px;" />
        <p style="color: #334155; line-height: 1.6; font-size: 1rem;">Hello,</p>
        <p style="color: #334155; line-height: 1.6; font-size: 1rem;">Thank you for choosing TripPlanner. Use the verification code below to complete your account registration:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 2rem; font-weight: 800; color: #1e40af; letter-spacing: 4px; padding: 12px 24px; background: #eff6ff; border-radius: 8px; border: 1px dashed #bfdbfe; display: inline-block;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 0.85rem; line-height: 1.6;">This code is valid for 5 minutes. If you did not request this verification, please ignore this email.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 0.8rem; text-align: center; margin: 0;">© 2026 TripPlanner. All rights reserved.</p>
      </div>
    `;

    try {
      await sendEmail({
        to: email,
        subject: `${otp} is your TripPlanner registration code`,
        text: `Your TripPlanner registration verification code is ${otp}. It expires in 5 minutes.`,
        html: emailHtml
      });
    } catch (err) {
      console.error("Nodemailer failed to deliver registration email:", err);
    }

    res.json({ success: true, message: "Verification code sent to your email" });
  })
);

// POST /api/auth/forgot-password-otp-send
router.post(
  "/forgot-password-otp-send",
  asyncHandler(async (req, res) => {
    const parsed = OtpSendSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { email } = parsed.data;

    const exists = await User.findOne({ email: email.toLowerCase() });
    if (!exists) {
      return res.status(404).json({ error: "No account found with this email address." });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);

    await Otp.create({ email: email.toLowerCase(), otp, expiresAt });

    console.log("\n========================================================");
    console.log(`🔑 [OTP VERIFICATION] Password Reset Code for ${email}: ${otp}`);
    console.log("========================================================\n");

    const emailHtml = `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto; padding: 20px; border: 1px solid #e2e8f0; border-radius: 12px; background: #ffffff;">
        <div style="text-align: center; margin-bottom: 20px;">
          <h2 style="color: #1e3a8a; margin: 0;">TripPlanner</h2>
          <p style="color: #64748b; margin: 4px 0 0; font-size: 0.9rem;">Password Recovery Service</p>
        </div>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin-bottom: 20px;" />
        <p style="color: #334155; line-height: 1.6; font-size: 1rem;">Hello,</p>
        <p style="color: #334155; line-height: 1.6; font-size: 1rem;">You requested a password reset for your TripPlanner account. Use the verification code below to reset your password:</p>
        <div style="text-align: center; margin: 30px 0;">
          <span style="font-size: 2rem; font-weight: 800; color: #b91c1c; letter-spacing: 4px; padding: 12px 24px; background: #fef2f2; border-radius: 8px; border: 1px dashed #fecaca; display: inline-block;">${otp}</span>
        </div>
        <p style="color: #64748b; font-size: 0.85rem; line-height: 1.6;">This code is valid for 5 minutes. If you did not request a password reset, please ignore this email and secure your account.</p>
        <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 20px 0;" />
        <p style="color: #94a3b8; font-size: 0.8rem; text-align: center; margin: 0;">© 2026 TripPlanner. All rights reserved.</p>
      </div>
    `;

    try {
      await sendEmail({
        to: email,
        subject: `${otp} is your TripPlanner password reset code`,
        text: `Your TripPlanner password reset verification code is ${otp}. It expires in 5 minutes.`,
        html: emailHtml
      });
    } catch (err) {
      console.error("Nodemailer failed to deliver password reset email:", err);
    }

    res.json({ success: true, message: "Reset code sent to your email" });
  })
);

// POST /api/auth/reset-password
router.post(
  "/reset-password",
  asyncHandler(async (req, res) => {
    const parsed = ResetPasswordSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { email, otp, newPassword } = parsed.data;

    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user) {
      return res.status(404).json({ error: "No account found with this email." });
    }

    const validOtp = await Otp.findOne({
      email: email.toLowerCase(),
      otp: otp.trim(),
      expiresAt: { $gte: new Date() }
    });

    if (!validOtp) {
      return res.status(400).json({ error: "Invalid or expired reset code." });
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    user.passwordHash = passwordHash;
    await user.save();

    await Otp.deleteMany({ email: email.toLowerCase() });

    res.json({ success: true, message: "Password reset successfully. Please login with your new password." });
  })
);

// GET /api/auth/me
router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user.sub);
    if (!user) return res.status(401).json({ error: "Invalid token user" });
    res.json({ user: toPublicUser(user) });
  })
);

// PUT /api/auth/profile
router.put(
  "/profile",
  requireAuth,
  asyncHandler(async (req, res) => {
    const parsed = ProfileUpdateSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: parsed.error.flatten() });
    const { name, currentPassword, newPassword } = parsed.data;

    const user = await User.findById(req.user.sub);
    if (!user) return res.status(404).json({ error: "User not found" });

    if (name) {
      user.name = name;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ error: "Current password is required to set a new password." });
      }
      const isOk = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!isOk) {
        return res.status(400).json({ error: "Incorrect current password." });
      }
      user.passwordHash = await bcrypt.hash(newPassword, 10);
    }

    await user.save();

    const token = signToken(user);
    res.json({ token, user: toPublicUser(user), message: "Profile updated successfully!" });
  })
);

module.exports = router;
