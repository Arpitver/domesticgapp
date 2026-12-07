import jwt from 'jsonwebtoken';
import nodemailer from 'nodemailer';

export class ApiError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

/** Haversine distance in km */
export function distanceKm(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/** ETA in minutes assuming an average urban speed of 28 km/h */
export const etaMinutes = (km) => Math.max(1, Math.round((km / 28) * 60));

export async function sendMail({ to, subject, html }) {
  if (!process.env.SMTP_HOST) {
    console.log(`\n[mail:dev] To: ${to}\nSubject: ${subject}\n${html}\n`);
    return false;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } : undefined,
  });
  await transporter.sendMail({ from: process.env.MAIL_FROM, to, subject, html });
  return true;
}

// Minimal validation helpers -------------------------------------------------
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export function validate(body, rules) {
  const errors = {};
  for (const [field, rule] of Object.entries(rules)) {
    const v = body[field];
    const empty = v === undefined || v === null || String(v).trim() === '';
    if (rule.required && empty) { errors[field] = `${rule.label || field} is required`; continue; }
    if (empty) continue;
    if (rule.email && !EMAIL_RE.test(v)) errors[field] = 'Enter a valid email address';
    else if (rule.min && String(v).length < rule.min) errors[field] = `${rule.label || field} must be at least ${rule.min} characters`;
    else if (rule.max && String(v).length > rule.max) errors[field] = `${rule.label || field} is too long`;
    else if (rule.number && Number.isNaN(Number(v))) errors[field] = `${rule.label || field} must be a number`;
    else if (rule.oneOf && !rule.oneOf.includes(v)) errors[field] = `${rule.label || field} is invalid`;
  }
  if (Object.keys(errors).length) throw new ApiError(422, 'Validation failed', errors);
}
