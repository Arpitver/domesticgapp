import { Router } from 'express';
import { User, Booking, Service } from '../models/index.js';
import { ApiError, asyncHandler } from '../utils/helpers.js';
import { protect, authorize } from '../middleware/auth.js';
import { notify } from '../socket.js';

const router = Router();
router.use(protect, authorize('admin'));

router.get('/stats', asyncHandler(async (_req, res) => {
  const [customers, providers, pendingProviders, bookings, active, revenueAgg] = await Promise.all([
    User.countDocuments({ role: 'customer' }),
    User.countDocuments({ role: 'provider' }),
    User.countDocuments({ role: 'provider', 'provider.verificationStatus': 'pending' }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: { $in: ['assigned', 'on_the_way', 'arrived', 'in_progress'] } }),
    Booking.aggregate([{ $match: { status: 'completed' } }, { $group: { _id: null, gross: { $sum: '$price' }, commission: { $sum: '$commission' } } }]),
  ]);

  const since = new Date(Date.now() - 13 * 864e5); since.setHours(0, 0, 0, 0);
  const perDay = await Booking.aggregate([
    { $match: { createdAt: { $gte: since } } },
    { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, bookings: { $sum: 1 }, revenue: { $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$price', 0] } } } },
  ]);
  const dayMap = Object.fromEntries(perDay.map((d) => [d._id, d]));
  const daily = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(since.getTime() + i * 864e5);
    const key = d.toISOString().slice(0, 10);
    return { date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }), bookings: dayMap[key]?.bookings || 0, revenue: dayMap[key]?.revenue || 0 };
  });

  const byService = await Booking.aggregate([
    { $group: { _id: '$service', value: { $sum: 1 } } },
    { $lookup: { from: 'services', localField: '_id', foreignField: '_id', as: 's' } },
    { $project: { name: { $arrayElemAt: ['$s.name', 0] }, value: 1 } },
    { $sort: { value: -1 } },
  ]);
  const byStatus = await Booking.aggregate([{ $group: { _id: '$status', value: { $sum: 1 } } }]);

  res.json({
    totals: { customers, providers, pendingProviders, bookings, active, revenue: revenueAgg[0]?.gross || 0, commission: revenueAgg[0]?.commission || 0 },
    daily, byService, byStatus: byStatus.map((s) => ({ name: s._id, value: s.value })),
  });
}));

router.get('/users', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.q) filter.$or = ['name', 'email'].map((f) => ({ [f]: new RegExp(String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }));
  const users = await User.find(filter).sort('-createdAt').limit(300).populate('provider.category', 'name');
  res.json({ users: users.map((u) => u.toSafe()) });
}));

router.patch('/users/:id/block', asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) throw new ApiError(404, 'User not found');
  if (u.role === 'admin') throw new ApiError(403, 'Admin accounts cannot be suspended');
  u.isBlocked = !!req.body.blocked;
  if (u.isBlocked && u.role === 'provider') u.provider.isOnline = false;
  await u.save();
  res.json({ user: u.toSafe() });
}));

router.delete('/users/:id', asyncHandler(async (req, res) => {
  const u = await User.findById(req.params.id);
  if (!u) throw new ApiError(404, 'User not found');
  if (u.role === 'admin') throw new ApiError(403, 'Admin accounts cannot be deleted');
  await u.deleteOne();
  res.json({ ok: true });
}));

router.patch('/providers/:id/verify', asyncHandler(async (req, res) => {
  const { status } = req.body;
  if (!['approved', 'rejected', 'pending'].includes(status)) throw new ApiError(422, 'Invalid status');
  const u = await User.findOne({ _id: req.params.id, role: 'provider' });
  if (!u) throw new ApiError(404, 'Provider not found');
  u.provider.verificationStatus = status;
  u.provider.isVerified = status === 'approved';
  if (status !== 'approved') u.provider.isOnline = false;
  await u.save();
  await notify(u._id, { title: status === 'approved' ? 'You are verified ✅' : 'Verification update', message: status === 'approved' ? 'Go online to start receiving bookings.' : `Your verification status is now ${status}.`, type: 'verification' });
  res.json({ user: u.toSafe() });
}));

router.get('/bookings', asyncHandler(async (req, res) => {
  const filter = req.query.status ? { status: req.query.status } : {};
  const bookings = await Booking.find(filter).sort('-createdAt').limit(300)
    .populate('service', 'name').populate('customer', 'name email').populate('provider', 'name email');
  res.json({ bookings });
}));

export default router;
