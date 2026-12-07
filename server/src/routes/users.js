import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { User, Notification } from '../models/index.js';
import { ApiError, asyncHandler, validate } from '../utils/helpers.js';
import { protect } from '../middleware/auth.js';

const router = Router();
router.use(protect);

const uploadDir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'uploads');
fs.mkdirSync(uploadDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => cb(null, `${req.user._id}-${Date.now()}${path.extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => (/^image\/(png|jpe?g|webp|gif)$/.test(file.mimetype) ? cb(null, true) : cb(new ApiError(400, 'Only image files are allowed'))),
});

router.put('/profile', asyncHandler(async (req, res) => {
  validate(req.body, { name: { required: true, min: 2, label: 'Name' }, phone: { max: 20, label: 'Phone' } });
  const u = req.user;
  u.name = req.body.name;
  u.phone = req.body.phone;
  if (u.role === 'provider') {
    const p = req.body.provider || {};
    if (p.headline !== undefined) u.provider.headline = p.headline;
    if (p.bio !== undefined) u.provider.bio = p.bio;
    if (p.experience !== undefined) u.provider.experience = Number(p.experience) || 0;
    if (p.hourlyRate !== undefined) u.provider.hourlyRate = Number(p.hourlyRate) || 0;
    if (p.category) u.provider.category = p.category;
  }
  await u.save();
  res.json({ user: u.toSafe() });
}));

router.post('/avatar', upload.single('avatar'), asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, 'No image uploaded');
  req.user.avatar = `/uploads/${req.file.filename}`;
  await req.user.save();
  res.json({ user: req.user.toSafe() });
}));

router.put('/settings', asyncHandler(async (req, res) => {
  for (const k of ['emailNotifications', 'pushNotifications', 'smsNotifications']) {
    if (typeof req.body[k] === 'boolean') req.user.settings[k] = req.body[k];
  }
  await req.user.save();
  res.json({ user: req.user.toSafe() });
}));

// ---- saved addresses ----
router.post('/addresses', asyncHandler(async (req, res) => {
  validate(req.body, { line: { required: true, min: 4, label: 'Address' }, label: { max: 20 } });
  req.user.addresses.push({ label: req.body.label || 'Home', line: req.body.line, city: req.body.city, lat: req.body.lat, lng: req.body.lng });
  await req.user.save();
  res.status(201).json({ user: req.user.toSafe() });
}));
router.delete('/addresses/:id', asyncHandler(async (req, res) => {
  req.user.addresses.pull({ _id: req.params.id });
  await req.user.save();
  res.json({ user: req.user.toSafe() });
}));

// ---- notifications ----
router.get('/notifications', asyncHandler(async (req, res) => {
  const items = await Notification.find({ user: req.user._id }).sort('-createdAt').limit(50);
  res.json({ notifications: items, unread: items.filter((n) => !n.read).length });
}));
router.patch('/notifications/read-all', asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { read: true });
  res.json({ ok: true });
}));
router.patch('/notifications/:id/read', asyncHandler(async (req, res) => {
  await Notification.updateOne({ _id: req.params.id, user: req.user._id }, { read: true });
  res.json({ ok: true });
}));

export default router;
