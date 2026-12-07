import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, Briefcase, Clock, MapPin, Navigation } from 'lucide-react';
import { Avatar, AvailabilityBadge, Stars, StatusBadge, ServiceIcon, SERVICE_COLORS } from './ui';
import { fmtDateTime, money } from '../lib/utils';

export function WorkerCard({ w, onBook, selected, compact }) {
  const disabled = w.availability === 'offline';
  return (
    <motion.div layout whileHover={{ y: -3 }} className={`card p-4 transition ${selected ? 'ring-2 ring-teal-400' : ''} ${disabled ? 'opacity-75' : ''}`}>
      <div className="flex items-start gap-3">
        <div className="relative"><Avatar user={w} size={56} /><BadgeCheck size={18} className="absolute -bottom-1 -right-1 rounded-full bg-white text-teal-500" /></div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center justify-between gap-2"><h4 className="truncate font-semibold">{w.name}</h4><AvailabilityBadge status={w.availability} /></div>
          <p className="text-xs font-medium text-teal-600">{w.category?.name}</p>
          <div className="mt-1 flex items-center gap-1.5 text-xs text-navy-500"><Stars value={w.rating} size={12} /><b className="text-navy-800">{w.rating || 'New'}</b><span>({w.reviewCount})</span></div>
        </div>
      </div>
      {!compact && w.headline && <p className="mt-3 line-clamp-2 text-xs text-navy-400">{w.headline}</p>}
      <div className="mt-3 grid grid-cols-3 gap-2 text-center text-xs">
        <div className="rounded-xl bg-navy-50 py-2"><Briefcase size={13} className="mx-auto mb-0.5 text-navy-400" /><b>{w.experience} yrs</b></div>
        <div className="rounded-xl bg-navy-50 py-2"><MapPin size={13} className="mx-auto mb-0.5 text-navy-400" /><b>{w.distanceKm != null ? `${w.distanceKm} km` : '—'}</b></div>
        <div className="rounded-xl bg-navy-50 py-2"><Clock size={13} className="mx-auto mb-0.5 text-navy-400" /><b>{w.etaMinutes != null ? `${w.etaMinutes} min` : '—'}</b></div>
      </div>
      {onBook && (
        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-sm text-navy-500">from <b className="text-navy-900">{money(Math.max(w.hourlyRate, w.category?.basePrice || 0))}</b></span>
          <button className="btn-primary px-4 py-2" disabled={disabled} onClick={() => onBook(w)}>{disabled ? 'Offline' : <>Book Now <ArrowRight size={14} /></>}</button>
        </div>
      )}
    </motion.div>
  );
}

export function BookingRow({ b, base, viewer }) {
  const other = viewer === 'provider' ? b.customer : b.provider;
  const color = SERVICE_COLORS.teal;
  return (
    <Link to={`${base}/bookings/${b._id}`} className="card group flex items-center gap-4 p-4 transition hover:-translate-y-0.5 hover:shadow-lift">
      <span className={`grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white ${color}`}><ServiceIcon name={b.service?.icon} size={22} /></span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><h4 className="truncate font-semibold">{b.service?.name}</h4><StatusBadge status={b.status} /></div>
        <p className="mt-0.5 truncate text-xs text-navy-400">{viewer === 'admin' ? `${b.customer?.name} → ${b.provider?.name}` : other?.name} · {fmtDateTime(b.scheduledAt)}</p>
        <p className="truncate text-xs text-navy-300">{b.address?.line}</p>
      </div>
      <div className="hidden text-right sm:block"><p className="font-semibold">{money(b.price)}</p><p className="text-xs text-navy-300">{b.paymentMethod}</p></div>
      <ArrowRight size={16} className="text-navy-200 transition group-hover:translate-x-1 group-hover:text-teal-500" />
    </Link>
  );
}

export const TrackBadge = () => <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-600"><Navigation size={12} />Live</span>;
