import { Router } from 'express';
import crypto from 'crypto';
import { User, Service } from '../models/index.js';
import { ApiError, asyncHandler, signToken, validate, sendMail } from '../utils/helpers.js';
import { protect } from '../middleware/auth.js';
import { notify } from '../socket.js';

const router = Router();

router.post('/register', asyncHandler(async (req, res) => {
  const { name, email, password, phone, role = 'customer', category, experience, hourlyRate } = req.body;
  validate(req.body, {
    name: { required: true, min: 2, label: 'Name' },
    email: { required: true, email: true, label: 'Email' },
    password: { required: true, min: 6, label: 'Password' },
    role: { oneOf: ['customer', 'provider'], label: 'Role' },
  });
  if (await User.findOne({ email: email.toLowerCase() })) throw new ApiError(409, 'An account with this email already exists', { email: 'Email already registered' });

  const data = { name, email, password, phone, role };
  if (role === 'provider') {
    if (!category) throw new ApiError(422, 'Validation failed', { category: 'Select your professional category' });
    if (!(await Service.findById(category))) throw new ApiError(422, 'Validation failed', { category: 'Invalid category' });
    data.provider = {
      category, experience: Number(experience) || 0, hourlyRate: Number(hourlyRate) || 0,
      headline: 'New professional on Domestic-Gap', verificationStatus: 'pending',
    };
  }
  const user = await User.create(data);
  if (role === 'provider') {
    const admins = await User.find({ role: 'admin' }).select('_id');
    await Promise.all(admins.map((a) => notify(a._id, { title: 'New provider awaiting verification', message: `${user.name} has registered as a professional.`, type: 'admin' })));
  }
  await notify(user._id, { title: 'Welcome to Domestic-Gap 🎉', message: role === 'provider' ? 'Your profile is under review. You can start receiving bookings once verified.' : 'Book trusted home professionals in a few taps.', type: 'welcome' });
  res.status(201).json({ token: signToken(user), user: user.toSafe() });
}));

router.post('/login', asyncHandler(async (req, res) => {
  validate(req.body, { email: { required: true, email: true, label: 'Email' }, password: { required: true, label: 'Password' } });
  const user = await User.findOne({ email: req.body.email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(req.body.password))) throw new ApiError(401, 'Invalid email or password');
  if (user.isBlocked) throw new ApiError(403, 'Your account has been suspended');
  res.json({ token: signToken(user), user: user.toSafe() });
}));

router.get('/me', protect, asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('provider.category', 'name icon slug');
  res.json({ user: user.toSafe() });
}));

router.post('/forgot-password', asyncHandler(async (req, res) => {
  validate(req.body, { email: { required: true, email: true, label: 'Email' } });
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  const response = { message: 'If that email exists, a reset link has been sent.' };
  if (user) {
    const raw = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto.createHash('sha256').update(raw).digest('hex');
    user.resetPasswordExpires = Date.now() + 30 * 60 * 1000;
    await user.save();
    const url = `${process.env.CLIENT_URL || 'http://localhost:5173'}/reset-password/${raw}`;
    const sent = await sendMail({ to: user.email, subject: 'Reset your Domestic-Gap password', html: `<p>Click to reset your password (valid 30 minutes):</p><p><a href="${url}">${url}</a></p>` });
    if (!sent && process.env.NODE_ENV !== 'production') response.devResetUrl = url; // dev convenience only
  }
  res.json(response);
}));

router.post('/reset-password/:token', asyncHandler(async (req, res) => {
  validate(req.body, { password: { required: true, min: 6, label: 'Password' } });
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({ resetPasswordToken: hashed, resetPasswordExpires: { $gt: Date.now() } }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) throw new ApiError(400, 'Reset link is invalid or has expired');
  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  res.json({ message: 'Password updated. You can now log in.' });
}));

router.post('/change-password', protect, asyncHandler(async (req, res) => {
  validate(req.body, { currentPassword: { required: true, label: 'Current password' }, newPassword: { required: true, min: 6, label: 'New password' } });
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(req.body.currentPassword))) throw new ApiError(422, 'Validation failed', { currentPassword: 'Current password is incorrect' });
  user.password = req.body.newPassword;
  await user.save();
  res.json({ message: 'Password changed' });
}));

export default router;
