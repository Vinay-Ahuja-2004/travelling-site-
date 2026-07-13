const jwt = require("jsonwebtoken");
const nodemailer = require("nodemailer");

const JWT_SECRET = process.env.JWT_SECRET;
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "7d";

if (!JWT_SECRET) {
  throw new Error("Missing JWT_SECRET in environment.");
}

function signToken(user) {
  return jwt.sign(
    { sub: String(user._id), role: user.role, email: user.email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
}

async function sendEmail({ to, subject, text, html }) {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || "587", 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.SMTP_FROM || `"TripPlanner" <no-reply@tripplanner.com>`;

  let transporter;

  if (host && user && pass) {
    // Real SMTP configuration
    transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });
  } else {
    // Fallback: Ethereal test account
    try {
      const testAccount = await nodemailer.createTestAccount();
      transporter = nodemailer.createTransport({
        host: "smtp.ethereal.email",
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass
        }
      });
    } catch (err) {
      console.error("Failed to create Ethereal test account:", err);
      return null;
    }
  }

  try {
    const info = await transporter.sendMail({ from, to, subject, text, html });
    console.log(`\n📧 [EMAIL SENT] Message ID: ${info.messageId}`);
    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      console.log(`🔗 [Ethereal Preview URL]: ${previewUrl}`);
    }
    console.log("");
    return info;
  } catch (err) {
    console.error("Error sending email:", err);
    throw err;
  }
}

function normalizeStr(v) {
  return String(v ?? "").trim().toLowerCase();
}

function dayBounds(yyyyMmDd) {
  const [y, m, d] = String(yyyyMmDd).split("-").map((x) => Number(x));
  const dt = new Date(y, m - 1, d, 0, 0, 0, 0);
  const end = new Date(y, m - 1, d, 23, 59, 59, 999);
  return { start: dt, end };
}

function dateMatches(dt, yyyyMmDd) {
  if (!dt || !yyyyMmDd) return true;
  const { start, end } = dayBounds(yyyyMmDd);
  let x;
  if (typeof dt === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dt)) {
    const [y, m, d] = dt.split("-").map((n) => Number(n));
    x = new Date(y, m - 1, d, 0, 0, 0, 0);
  } else {
    x = dt instanceof Date ? dt : new Date(dt);
  }
  return x >= start && x <= end;
}

function levenshteinDistance(a, b) {
  const aLen = a.length, bLen = b.length;
  const matrix = Array(aLen + 1).fill(null).map(() => Array(bLen + 1).fill(0));
  
  for (let i = 0; i <= aLen; i++) matrix[i][0] = i;
  for (let j = 0; j <= bLen; j++) matrix[0][j] = j;
  
  for (let i = 1; i <= aLen; i++) {
    for (let j = 1; j <= bLen; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[aLen][bLen];
}

function fuzzyMatch(searchTerm, dbValue) {
  if (!searchTerm || !dbValue) return false;
  if (dbValue.includes(searchTerm)) return true;
  const distance = levenshteinDistance(searchTerm, dbValue);
  return distance <= 2;
}

function toPublicUser(u) {
  return {
    id: String(u._id),
    name: u.name,
    email: u.email,
    role: u.role,
    createdAt: u.createdAt,
  };
}

module.exports = {
  signToken,
  sendEmail,
  normalizeStr,
  dayBounds,
  dateMatches,
  levenshteinDistance,
  fuzzyMatch,
  toPublicUser,
};
