import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { ArrowLeft, Check, Clock, FileText, MapPin, MessageSquare, Navigation, Phone, Star, XCircle } from 'lucide-react';
import { api, parseError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useBookingLive, useFetch } from '../lib/hooks';
import LiveMap from '../components/map/LiveMap';
import LocationSharer from '../components/LocationSharer';
import { Avatar, ErrorState, Field, Modal, PageLoader, Spinner, Stars, StatusBadge } from '../components/ui';
import { cx, fmtDateTime, fmtTime, LIVE_STATUSES, money, STATUS_FLOW, STATUS_META } from '../lib/utils';

const PROVIDER_ACTIONS = {
  confirmed: [['assigned', 'Accept booking', 'btn-primary'], ['rejected', 'Decline', 'btn-danger']],
  assigned: [['on_the_way', 'Start trip', 'btn-primary']],
  on_the_way: [['arrived', "I've arrived", 'btn-primary']],
  arrived: [['in_progress', 'Start service', 'btn-primary']],
  in_progress: [['completed', 'Mark completed', 'btn-primary']],
};

function Timeline({ booking }) {
  const reached = Object.fromEntries((booking.timeline || []).map((t) => [t.status, t.at]));
  const idx = STATUS_FLOW.indexOf(booking.status);
  return (
    <ol className="relative space-y-0">
      {STATUS_FLOW.map((s, i) => {
        const done = reached[s] != null && (idx === -1 || i <= idx);
        const current = i === idx;
        return (
          <li key={s} className="relative flex gap-4 pb-6 last:pb-0">
            {i < STATUS_FLOW.length - 1 && <span className={cx('absolute left-[17px] top-9 h-[calc(100%-2rem)] w-0.5', done && i < idx ? 'bg-teal-400' : 'bg-navy-100')} />}
            <span className="relative">
              {current && booking.status !== 'completed' && <span className="absolute inset-0 animate-pulseRing rounded-full bg-teal-400/60" />}
              <motion.span initial={false} animate={{ scale: current ? 1.1 : 1 }} className={cx('relative grid h-9 w-9 place-items-center rounded-full text-sm font-bold ring-4 ring-white', done ? 'bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-glow' : 'bg-navy-50 text-navy-300')}>{done && !current ? <Check size={16} /> : i + 1}</motion.span>
            </span>
            <div className="pt-1.5"><p className={cx('text-sm font-semibold', done ? 'text-navy-900' : 'text-navy-300')}>{STATUS_META[s].label}</p>{reached[s] && done && <p className="text-xs text-navy-400">{fmtTime(reached[s])}</p>}</div>
          </li>
        );
      })}
    </ol>
  );
}

function ReviewModal({ open, onClose, booking, onDone }) {
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try { await api.post(`/bookings/${booking._id}/review`, { rating, comment }); toast.success('Thanks for your feedback!'); onDone(); onClose(); }
    catch (e) { toast.error(parseError(e).message); } finally { setBusy(false); }
  };
  return (
    <Modal open={open} onClose={onClose} title="Rate your experience">
      <div className="flex flex-col items-center gap-3 py-2"><Avatar user={booking.provider} size={64} /><p className="font-semibold">{booking.provider?.name}</p><Stars value={rating} size={32} onChange={setRating} /></div>
      <Field as="textarea" className="mt-3" label="Your review (optional)" placeholder="What went well?" value={comment} onChange={(e) => setComment(e.target.value)} maxLength={500} />
      <button className="btn-primary mt-4 w-full" onClick={submit} disabled={busy}>{busy ? <Spinner /> : 'Submit review'}</button>
    </Modal>
  );
}

export default function BookingTrack() {
  const { id } = useParams();
  const { user } = useAuth();
  const nav = useNavigate();
  const base = user.role === 'admin' ? '/admin' : user.role === 'provider' ? '/provider' : '/app';
  const { data, loading, error, reload, setData } = useFetch(`/bookings/${id}`);
  const [busy, setBusy] = useState(false);
  const [review, setReview] = useState(false);
  const [mine, setMine] = useState(null); // provider's local simulated/GPS position

  const b = data?.booking;
  const live = useBookingLive(id, data?.booking?.tracking, (nb) => setData((p) => ({ booking: { ...p?.booking, ...nb, tracking: p?.booking?.tracking } })));

  const isProvider = user.role === 'provider';
  const customerPos = b?.address?.lat != null ? { lat: b.address.lat, lng: b.address.lng } : null;
  const loc = b?.provider?.provider?.location?.coordinates;
  const workerPos = live?.lat != null ? { lat: live.lat, lng: live.lng } : mine || (loc ? { lat: loc[1], lng: loc[0] } : null);
  const isLive = b && LIVE_STATUSES.includes(b.status);

  const setStatus = async (status) => {
    setBusy(true);
    try { const r = await api.patch(`/bookings/${id}/status`, { status }); setData({ booking: { ...r.data.booking, tracking: b.tracking } }); toast.success('Status updated'); }
    catch (e) { toast.error(parseError(e).message); } finally { setBusy(false); }
  };

  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const other = isProvider ? b.customer : b.provider;
  const canCancel = user.role === 'customer' && ['confirmed', 'assigned'].includes(b.status);
  const actions = isProvider ? PROVIDER_ACTIONS[b.status] || [] : [];

  return (
    <div className="mx-auto max-w-6xl">
      <Link to={`${base}/bookings`} className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-navy-400 hover:text-teal-600"><ArrowLeft size={15} />All bookings</Link>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-2xl font-bold sm:text-3xl">{b.service?.name}</h1><p className="text-sm text-navy-400">Booking #{b._id.slice(-6).toUpperCase()} · {fmtDateTime(b.scheduledAt)}</p></div>
        <StatusBadge status={b.status} />
      </div>

      {['cancelled', 'rejected'].includes(b.status) && <div className="mb-5 flex items-center gap-3 rounded-2xl bg-rose-50 p-4 text-sm font-medium text-rose-700"><XCircle size={18} />This booking was {b.status === 'rejected' ? 'declined by the professional' : 'cancelled'}.{user.role === 'customer' && <Link to={`/app/book?service=${b.service?._id}`} className="ml-auto font-semibold underline">Book another pro</Link>}</div>}

      <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-6">
          {/* Map */}
          <div className="card overflow-hidden">
            <div className="relative">
              {customerPos ? <LiveMap className="h-[22rem] sm:h-[28rem] rounded-none" customer={customerPos} worker={isLive ? workerPos : null} workerLabel={other?.name?.split(' ')[0]} /> : <div className="grid h-72 place-items-center bg-navy-50 text-sm text-navy-400">No coordinates were saved for this address.</div>}
              {isLive && (
                <motion.div initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} className="absolute inset-x-3 bottom-3 z-[500] grid grid-cols-3 divide-x divide-navy-50 rounded-2xl bg-white/95 p-3 text-center shadow-lift backdrop-blur">
                  <div><p className="text-[10px] font-semibold uppercase text-navy-400">ETA</p><p className="text-lg font-extrabold text-teal-600">{b.status === 'arrived' || b.status === 'in_progress' ? '—' : live?.etaMinutes != null ? `${live.etaMinutes} min` : '…'}</p></div>
                  <div><p className="text-[10px] font-semibold uppercase text-navy-400">Distance</p><p className="text-lg font-extrabold">{live?.distanceKm != null ? `${live.distanceKm} km` : '…'}</p></div>
                  <div><p className="text-[10px] font-semibold uppercase text-navy-400">Status</p><p className="text-sm font-bold leading-7">{STATUS_META[b.status].short}</p></div>
                </motion.div>
              )}
            </div>
          </div>

          {isProvider && ['assigned', 'on_the_way'].includes(b.status) && <LocationSharer bookingId={b._id} start={workerPos} target={customerPos} onPosition={setMine} />}

          {/* Details */}
          <div className="card p-5">
            <h3 className="mb-3 font-semibold">Service details</h3>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex gap-3"><MapPin className="mt-0.5 shrink-0 text-teal-500" size={17} /><div><dt className="text-xs text-navy-400">Address</dt><dd className="font-medium">{b.address?.line}</dd></div></div>
              <div className="flex gap-3"><Clock className="mt-0.5 shrink-0 text-teal-500" size={17} /><div><dt className="text-xs text-navy-400">Scheduled</dt><dd className="font-medium">{fmtDateTime(b.scheduledAt)}</dd></div></div>
              <div className="flex gap-3"><FileText className="mt-0.5 shrink-0 text-teal-500" size={17} /><div><dt className="text-xs text-navy-400">Notes</dt><dd className="font-medium">{b.notes || '—'}</dd></div></div>
              <div className="flex gap-3"><Navigation className="mt-0.5 shrink-0 text-teal-500" size={17} /><div><dt className="text-xs text-navy-400">Price · Payment</dt><dd className="font-medium">{money(b.price)} · {b.paymentMethod}</dd></div></div>
            </dl>
          </div>
        </div>

        <div className="space-y-6">
          {/* Contact */}
          <div className="card p-5">
            <p className="label">{isProvider ? 'Customer' : user.role === 'admin' ? 'Professional' : 'Your professional'}</p>
            <div className="flex items-center gap-3">
              <Avatar user={user.role === 'admin' ? b.provider : other} size={56} />
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{(user.role === 'admin' ? b.provider : other)?.name}</p>
                {!isProvider && <p className="flex items-center gap-1.5 text-xs text-navy-400"><Star size={12} className="fill-amber-400 text-amber-400" />{b.provider?.provider?.rating || 'New'} · {b.provider?.provider?.experience || 0} yrs exp</p>}</div>
            </div>
            {(other?.phone) && <a href={`tel:${other.phone}`} className="btn-outline mt-4 w-full"><Phone size={16} />{other.phone}</a>}
          </div>

          {/* Timeline */}
          <div className="card p-5"><h3 className="mb-5 font-semibold">Booking status</h3><Timeline booking={b} /></div>

          {/* Actions */}
          {(actions.length > 0 || canCancel || (user.role === 'customer' && b.status === 'completed')) && (
            <div className="card space-y-2 p-5">
              {actions.map(([s, l, cls]) => <button key={s} className={cx(cls, 'w-full')} disabled={busy} onClick={() => setStatus(s)}>{busy ? <Spinner /> : l}</button>)}
              {canCancel && <button className="btn-danger w-full" disabled={busy} onClick={() => confirm('Cancel this booking?') && setStatus('cancelled')}>Cancel booking</button>}
              {user.role === 'customer' && b.status === 'completed' && (b.review?.rating ? <div className="text-center text-sm"><Stars value={b.review.rating} size={18} /><p className="mt-1 text-navy-400">You rated this service</p></div> : <button className="btn-primary w-full" onClick={() => setReview(true)}><Star size={16} />Rate this service</button>)}
            </div>
          )}
          {isProvider && b.review?.rating && <div className="card p-5"><p className="label">Customer review</p><Stars value={b.review.rating} size={18} /><p className="mt-2 text-sm text-navy-500">{b.review.comment || 'No comment left.'}</p></div>}
        </div>
      </div>
      {review && <ReviewModal open={review} onClose={() => setReview(false)} booking={b} onDone={reload} />}
    </div>
  );
}
