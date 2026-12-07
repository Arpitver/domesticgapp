import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { User, Booking, Notification } from './models/index.js';
import { distanceKm, etaMinutes } from './utils/helpers.js';

let io;
export const getIO = () => io;

export function initSocket(httpServer, origin) {
  io = new Server(httpServer, { cors: { origin, credentials: true } });

  // JWT handshake authentication
  io.use(async (socket, next) => {
    try {
      const payload = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
      const user = await User.findById(payload.id).select('name role');
      if (!user) return next(new Error('unauthorized'));
      socket.user = user;
      next();
    } catch {
      next(new Error('unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    const uid = String(socket.user._id);
    socket.join(`user:${uid}`);
    if (socket.user.role === 'admin') socket.join('admins');

    // Join the tracking room of a booking (customer or provider of that booking only)
    socket.on('booking:join', async (bookingId, ack) => {
      try {
        const b = await Booking.findById(bookingId);
        const ok = b && [String(b.customer), String(b.provider)].includes(uid);
        if (!ok && socket.user.role !== 'admin') return ack?.({ ok: false });
        socket.join(`booking:${bookingId}`);
        ack?.({ ok: true });
      } catch { ack?.({ ok: false }); }
    });
    socket.on('booking:leave', (bookingId) => socket.leave(`booking:${bookingId}`));

    // Provider streams live location
    socket.on('location:update', async ({ bookingId, lat, lng } = {}) => {
      if (socket.user.role !== 'provider' || typeof lat !== 'number' || typeof lng !== 'number') return;
      try {
        await User.updateOne(
          { _id: uid },
          { 'provider.location': { type: 'Point', coordinates: [lng, lat] }, 'provider.locationUpdatedAt': new Date() }
        );
        if (!bookingId) return;
        const b = await Booking.findOne({ _id: bookingId, provider: uid });
        if (!b || !['assigned', 'on_the_way', 'arrived', 'in_progress'].includes(b.status)) return;
        const km = b.address?.lat != null ? distanceKm(lat, lng, b.address.lat, b.address.lng) : null;
        io.to(`booking:${bookingId}`).emit('booking:location', {
          bookingId, lat, lng,
          distanceKm: km != null ? Number(km.toFixed(2)) : null,
          etaMinutes: km != null ? etaMinutes(km) : null,
          at: Date.now(),
        });
      } catch (e) { console.error('location:update', e.message); }
    });
  });
  return io;
}

/** Create a persisted notification and push it live */
export async function notify(userId, { title, message, type = 'info', booking }) {
  const n = await Notification.create({ user: userId, title, message, type, booking });
  io?.to(`user:${userId}`).emit('notification:new', n);
  return n;
}

export const emitBookingUpdate = (booking) => {
  const payload = booking.toObject ? booking.toObject() : booking;
  const id = String(payload._id);
  io?.to(`booking:${id}`).to(`user:${payload.customer?._id || payload.customer}`).to(`user:${payload.provider?._id || payload.provider}`)
    .emit('booking:updated', payload);
  io?.to('admins').emit('admin:refresh');
};
