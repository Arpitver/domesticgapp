import { Router } from 'express';
import { Service, User, Booking } from '../models/index.js';
import { ApiError, asyncHandler, distanceKm, etaMinutes, validate } from '../utils/helpers.js';
import { protect, authorize } from '../middleware/auth.js';
import { notify, getIO } from '../socket.js';

export const servicesRouter = Router();
export const providersRouter = Router();

/* ------------------------------ Services ------------------------------ */
servicesRouter.get('/', asyncHandler(async (req, res) => {
  const filter = req.query.all === '1' ? {} : { isActive: true };
  const services = await Service.find(filter).sort('name').lean();
  const counts = await User.aggregate([
    { $match: { role: 'provider', 'provider.verificationStatus': 'approved' } },
    { $group: { _id: '$provider.category', n: { $sum: 1 } } },
  ]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.json({ services: services.map((s) => ({ ...s, providerCount: map[String(s._id)] || 0 })) });
}));

servicesRouter.post('/', protect, authorize('admin'), asyncHandler(async (req, res) => {
  validate(req.body, { name: { required: true, min: 2, label: 'Name' }, basePrice: { number: true, label: 'Base price' } });
  const s = await Service.create(req.body);
  res.status(201).json({ service: s });
}));
servicesRouter.put('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  const s = await Service.findById(req.params.id);
  if (!s) throw new ApiError(404, 'Service not found');
  Object.assign(s, req.body);
  await s.save();
  res.json({ service: s });
}));
servicesRouter.delete('/:id', protect, authorize('admin'), asyncHandler(async (req, res) => {
  if (await User.exists({ 'provider.category': req.params.id })) throw new ApiError(409, 'Providers are using this category. Deactivate it instead.');
  await Service.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
}));

/* ------------------------------ Providers ------------------------------ */
const ACTIVE = ['assigned', 'on_the_way', 'arrived', 'in_progress'];

// Public-ish list of nearby professionals (requires login so customers see live availability)
providersRouter.get('/', protect, asyncHandler(async (req, res) => {
  const { service, lat, lng, q, radius = 50, onlineOnly } = req.query;
  const filter = { role: 'provider', isBlocked: false, 'provider.verificationStatus': 'approved' };
  if (service) filter['provider.category'] = service;
  if (onlineOnly === '1') filter['provider.isOnline'] = true;
  if (q) filter.name = new RegExp(String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

  const providers = await User.find(filter).populate('provider.category', 'name icon slug basePrice').limit(200);
  const busy = new Set((await Booking.distinct('provider', { status: { $in: ACTIVE }, provider: { $in: providers.map((p) => p._id) } })).map(String));

  const hasPos = lat !== undefined && lng !== undefined && lat !== '' && lng !== '';
  let list = providers.map((p) => {
    const [pLng, pLat] = p.provider.location.coordinates;
    const dist = hasPos ? distanceKm(Number(lat), Number(lng), pLat, pLng) : null;
    const availability = !p.provider.isOnline ? 'offline' : busy.has(String(p._id)) ? 'busy' : 'available';
    return {
      _id: p._id, name: p.name, avatar: p.avatar, phone: p.phone,
      category: p.provider.category, headline: p.provider.headline, bio: p.provider.bio,
      experience: p.provider.experience, hourlyRate: p.provider.hourlyRate,
      rating: p.provider.rating, reviewCount: p.provider.reviewCount, jobsCompleted: p.provider.jobsCompleted,
      location: { lat: pLat, lng: pLng }, availability,
      distanceKm: dist != null ? Number(dist.toFixed(1)) : null,
      etaMinutes: dist != null ? etaMinutes(dist) : null,
    };
  });
  if (hasPos) list = list.filter((p) => p.distanceKm <= Number(radius));
  const rank = { available: 0, busy: 1, offline: 2 };
  list.sort((a, b) => rank[a.availability] - rank[b.availability] || (a.distanceKm ?? 0) - (b.distanceKm ?? 0) || b.rating - a.rating);
  res.json({ providers: list });
}));

providersRouter.get('/:id/reviews', protect, asyncHandler(async (req, res) => {
  const reviews = await Booking.find({ provider: req.params.id, 'review.rating': { $exists: true } })
    .sort('-review.createdAt').limit(20).populate('customer', 'name avatar').populate('service', 'name');
  res.json({ reviews: reviews.map((b) => ({ _id: b._id, customer: b.customer, service: b.service, ...b.review.toObject() })) });
}));

// Provider: toggle online/offline
providersRouter.patch('/me/availability', protect, authorize('provider'), asyncHandler(async (req, res) => {
  const u = req.user;
  if (u.provider.verificationStatus !== 'approved' && req.body.isOnline) throw new ApiError(403, 'Your profile must be verified before you can go online');
  u.provider.isOnline = !!req.body.isOnline;
  await u.save();
  getIO()?.emit('provider:availability', { id: u._id, isOnline: u.provider.isOnline });
  res.json({ user: u.toSafe() });
}));

// Provider: set base location (e.g. from browser geolocation) outside of a booking
providersRouter.patch('/me/location', protect, authorize('provider'), asyncHandler(async (req, res) => {
  const { lat, lng } = req.body;
  if (typeof lat !== 'number' || typeof lng !== 'number') throw new ApiError(422, 'Validation failed', { location: 'lat and lng must be numbers' });
  req.user.provider.location = { type: 'Point', coordinates: [lng, lat] };
  req.user.provider.locationUpdatedAt = new Date();
  await req.user.save();
  res.json({ user: req.user.toSafe() });
}));

// Provider: earnings overview
providersRouter.get('/me/earnings', protect, authorize('provider'), asyncHandler(async (req, res) => {
  const done = await Booking.find({ provider: req.user._id, status: 'completed' }).sort('-updatedAt').populate('service', 'name').populate('customer', 'name');
  const net = (b) => b.price - b.commission;
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekAgo = new Date(Date.now() - 7 * 864e5);
  const monthAgo = new Date(Date.now() - 30 * 864e5);
  const sum = (since) => done.filter((b) => b.updatedAt >= since).reduce((s, b) => s + net(b), 0);
  const daily = [];
  for (let i = 6; i >= 0; i--) {
    const d0 = new Date(startOfDay.getTime() - i * 864e5);
    const d1 = new Date(d0.getTime() + 864e5);
    daily.push({ day: d0.toLocaleDateString('en-US', { weekday: 'short' }), amount: done.filter((b) => b.updatedAt >= d0 && b.updatedAt < d1).reduce((s, b) => s + net(b), 0) });
  }
  res.json({
    total: done.reduce((s, b) => s + net(b), 0), today: sum(startOfDay), week: sum(weekAgo), month: sum(monthAgo),
    jobs: done.length, daily,
    recent: done.slice(0, 8).map((b) => ({ _id: b._id, service: b.service?.name, customer: b.customer?.name, amount: net(b), at: b.updatedAt })),
  });
}));
