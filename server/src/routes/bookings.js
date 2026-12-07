import { Router } from 'express';
import { Booking, User, Service } from '../models/index.js';
import { ApiError, asyncHandler, validate, distanceKm, etaMinutes } from '../utils/helpers.js';
import { protect, authorize } from '../middleware/auth.js';
import { notify, emitBookingUpdate } from '../socket.js';

const router = Router();
router.use(protect);

const populate = (q) => q
  .populate('service', 'name icon slug')
  .populate('customer', 'name phone avatar email')
  .populate('provider', 'name phone avatar provider.rating provider.reviewCount provider.experience provider.location provider.headline');

const LABEL = {
  assigned: 'Professional Assigned', on_the_way: 'On The Way', arrived: 'Arrived',
  in_progress: 'Service In Progress', completed: 'Completed', rejected: 'Declined', cancelled: 'Cancelled',
};
const PROVIDER_FLOW = { confirmed: ['assigned', 'rejected'], assigned: ['on_the_way'], on_the_way: ['arrived'], arrived: ['in_progress'], in_progress: ['completed'] };

router.post('/', authorize('customer'), asyncHandler(async (req, res) => {
  const { providerId, serviceId, address, scheduledAt, notes, paymentMethod } = req.body;
  validate(req.body, { providerId: { required: true }, serviceId: { required: true }, scheduledAt: { required: true, label: 'Date & time' } });
  if (!address?.line || address.line.trim().length < 4) throw new ApiError(422, 'Validation failed', { address: 'Enter the service address' });
  const when = new Date(scheduledAt);
  if (Number.isNaN(+when) || when.getTime() < Date.now() - 5 * 60 * 1000) throw new ApiError(422, 'Validation failed', { scheduledAt: 'Choose a time in the future' });

  const [provider, service] = await Promise.all([User.findOne({ _id: providerId, role: 'provider', isBlocked: false }), Service.findById(serviceId)]);
  if (!provider || provider.provider.verificationStatus !== 'approved') throw new ApiError(404, 'Professional not found');
  if (!service) throw new ApiError(404, 'Service not found');
  if (String(provider.provider.category) !== String(service._id)) throw new ApiError(422, 'This professional does not offer that service');
  if (!provider.provider.isOnline) throw new ApiError(409, 'This professional is currently offline. Pick another one.');

  // Avoid double-booking the same hour
  const clash = await Booking.exists({ provider: provider._id, status: { $in: ['confirmed', 'assigned', 'on_the_way', 'arrived', 'in_progress'] }, scheduledAt: { $gte: new Date(+when - 60 * 60 * 1000 + 1), $lt: new Date(+when + 60 * 60 * 1000) } });
  if (clash) throw new ApiError(409, 'This professional already has a booking around that time. Choose another slot.');

  const price = Math.max(service.basePrice, provider.provider.hourlyRate || 0);
  const commission = Math.round((price * Number(process.env.PLATFORM_COMMISSION || 15)) / 100);
  const booking = await Booking.create({
    customer: req.user._id, provider: provider._id, service: service._id,
    address: { line: address.line.trim(), lat: address.lat, lng: address.lng },
    scheduledAt: when, notes, price, commission, paymentMethod: paymentMethod === 'online' ? 'online' : 'cash',
    timeline: [{ status: 'confirmed' }],
  });
  const full = await populate(Booking.findById(booking._id));
  await notify(provider._id, { title: 'New booking request', message: `${req.user.name} requested ${service.name} on ${when.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}.`, type: 'booking', booking: booking._id });
  await notify(req.user._id, { title: 'Booking confirmed', message: `Your ${service.name} request was sent to ${provider.name}.`, type: 'booking', booking: booking._id });
  emitBookingUpdate(full);
  res.status(201).json({ booking: full });
}));

router.get('/', asyncHandler(async (req, res) => {
  const filter = {};
  if (req.user.role === 'customer') filter.customer = req.user._id;
  else if (req.user.role === 'provider') filter.provider = req.user._id;
  if (req.query.status) filter.status = { $in: String(req.query.status).split(',') };
  const bookings = await populate(Booking.find(filter).sort('-createdAt').limit(200));
  res.json({ bookings });
}));

router.get('/:id', asyncHandler(async (req, res) => {
  const b = await populate(Booking.findById(req.params.id));
  if (!b) throw new ApiError(404, 'Booking not found');
  const mine = [String(b.customer._id), String(b.provider._id)].includes(String(req.user._id));
  if (!mine && req.user.role !== 'admin') throw new ApiError(403, 'Not your booking');
  const out = b.toObject();
  const loc = b.provider.provider?.location?.coordinates;
  if (loc && b.address.lat != null) {
    const km = distanceKm(loc[1], loc[0], b.address.lat, b.address.lng);
    out.tracking = { lat: loc[1], lng: loc[0], distanceKm: Number(km.toFixed(2)), etaMinutes: etaMinutes(km) };
  }
  res.json({ booking: out });
}));

router.patch('/:id/status', asyncHandler(async (req, res) => {
  const { status } = req.body;
  const b = await Booking.findById(req.params.id);
  if (!b) throw new ApiError(404, 'Booking not found');
  const role = req.user.role;
  const uid = String(req.user._id);

  if (role === 'provider') {
    if (String(b.provider) !== uid) throw new ApiError(403, 'Not your booking');
    if (!(PROVIDER_FLOW[b.status] || []).includes(status)) throw new ApiError(409, `Cannot move booking from "${b.status}" to "${status}"`);
  } else if (role === 'customer') {
    if (String(b.customer) !== uid) throw new ApiError(403, 'Not your booking');
    if (status !== 'cancelled' || !['confirmed', 'assigned'].includes(b.status)) throw new ApiError(409, 'You can only cancel before the professional is on the way');
  } else if (!['cancelled', 'completed', 'rejected'].includes(status)) {
    throw new ApiError(409, 'Admins may only cancel, reject or complete bookings');
  }

  b.status = status;
  b.timeline.push({ status });

  if (status === 'completed') {
    const p = await User.findById(b.provider);
    p.provider.jobsCompleted += 1;
    p.provider.earnings += b.price - b.commission;
    await p.save();
  }
  await b.save();

  const full = await populate(Booking.findById(b._id));
  const text = LABEL[status];
  const otherId = role === 'customer' ? b.provider : b.customer;
  await notify(otherId, { title: `Booking update: ${text}`, message: `${full.service.name} — ${text.toLowerCase()}.`, type: 'booking', booking: b._id });
  if (role === 'admin') await notify(role === 'admin' ? b.provider : b.customer, { title: `Booking ${text.toLowerCase()} by admin`, message: full.service.name, type: 'booking', booking: b._id });
  emitBookingUpdate(full);
  res.json({ booking: full });
}));

router.post('/:id/review', authorize('customer'), asyncHandler(async (req, res) => {
  const rating = Number(req.body.rating);
  if (!(rating >= 1 && rating <= 5)) throw new ApiError(422, 'Validation failed', { rating: 'Rating must be between 1 and 5' });
  const b = await Booking.findOne({ _id: req.params.id, customer: req.user._id });
  if (!b) throw new ApiError(404, 'Booking not found');
  if (b.status !== 'completed') throw new ApiError(409, 'You can review only completed bookings');
  if (b.review?.rating) throw new ApiError(409, 'You already reviewed this booking');
  b.review = { rating, comment: (req.body.comment || '').slice(0, 500), createdAt: new Date() };
  await b.save();

  const agg = await Booking.aggregate([{ $match: { provider: b.provider, 'review.rating': { $exists: true } } }, { $group: { _id: null, avg: { $avg: '$review.rating' }, n: { $sum: 1 } } }]);
  await User.updateOne({ _id: b.provider }, { 'provider.rating': Number((agg[0]?.avg || 0).toFixed(1)), 'provider.reviewCount': agg[0]?.n || 0 });
  await notify(b.provider, { title: `New ${rating}★ review`, message: b.review.comment || 'A customer rated your service.', type: 'review', booking: b._id });
  res.json({ booking: await populate(Booking.findById(b._id)) });
}));

export default router;
