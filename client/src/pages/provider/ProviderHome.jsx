import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { AlertCircle, ArrowRight, Briefcase, Check, Clock, MapPin, Phone, ShieldCheck, Star, Wallet, X } from 'lucide-react';
import { api, parseError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useSocket, useSocketEvent } from '../../context/SocketContext';
import { useBookingLive, useFetch } from '../../lib/hooks';
import LiveMap from '../../components/map/LiveMap';
import LocationSharer from '../../components/LocationSharer';
import { BookingRow } from '../../components/BookingParts';
import { Avatar, EmptyState, ErrorState, Skeleton, Spinner, StatCard, StatusBadge, Toggle, fade } from '../../components/ui';
import { fmtDateTime, LIVE_STATUSES, money, STATUS_META, timeAgo } from '../../lib/utils';

function RequestCard({ b, onAct }) {
  const [busy, setBusy] = useState('');
  const act = async (status) => {
    setBusy(status);
    try { await api.patch(`/bookings/${b._id}/status`, { status }); toast.success(status === 'assigned' ? 'Booking accepted' : 'Booking declined'); onAct(); }
    catch (e) { toast.error(parseError(e).message); } finally { setBusy(''); }
  };
  return (
    <motion.div layout initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="card border-l-4 border-l-amber-400 p-4">
      <div className="flex items-start gap-3">
        <Avatar user={b.customer} size={46} />
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center justify-between gap-2"><p className="font-semibold">{b.customer?.name}</p><span className="font-bold text-teal-600">{money(b.price - b.commission)}</span></div>
          <p className="text-sm font-medium">{b.service?.name}</p>
          <p className="mt-1 flex items-center gap-1.5 text-xs text-navy-400"><Clock size={12} />{fmtDateTime(b.scheduledAt)}</p>
          <p className="flex items-start gap-1.5 text-xs text-navy-400"><MapPin size={12} className="mt-0.5 shrink-0" /><span className="line-clamp-2">{b.address?.line}</span></p>
          {b.notes && <p className="mt-1 rounded-lg bg-navy-50 px-2 py-1 text-xs text-navy-500">“{b.notes}”</p>}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button className="btn-danger" disabled={!!busy} onClick={() => act('rejected')}>{busy === 'rejected' ? <Spinner /> : <><X size={15} />Reject</>}</button>
        <button className="btn-primary" disabled={!!busy} onClick={() => act('assigned')}>{busy === 'assigned' ? <Spinner /> : <><Check size={15} />Accept</>}</button>
      </div>
    </motion.div>
  );
}

function ActiveJob({ b, onRefresh }) {
  const { user } = useAuth();
  const live = useBookingLive(b._id, null, onRefresh);
  const [mine, setMine] = useState(null);
  const loc = user.provider?.location?.coordinates;
  const start = mine || (live?.lat != null ? { lat: live.lat, lng: live.lng } : loc ? { lat: loc[1], lng: loc[0] } : null);
  const target = b.address?.lat != null ? { lat: b.address.lat, lng: b.address.lng } : null;
  return (
    <div className="card overflow-hidden">
      <div className="grid lg:grid-cols-[1fr_1.1fr]">
        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wide text-teal-600">Active request</span><StatusBadge status={b.status} /></div>
          <div><h3 className="text-xl font-bold">{b.service?.name}</h3><p className="text-sm text-navy-400">{fmtDateTime(b.scheduledAt)}</p></div>
          <div className="flex items-center gap-3 rounded-2xl bg-navy-50 p-3"><Avatar user={b.customer} size={44} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{b.customer?.name}</p><p className="truncate text-xs text-navy-400">{b.address?.line}</p></div>{b.customer?.phone && <a href={`tel:${b.customer.phone}`} className="grid h-10 w-10 place-items-center rounded-xl bg-white text-teal-600 shadow-card"><Phone size={16} /></a>}</div>
          {['assigned', 'on_the_way'].includes(b.status) && <LocationSharer compact bookingId={b._id} start={start} target={target} onPosition={setMine} />}
          <Link to={`/provider/bookings/${b._id}`} className="btn-primary w-full">Manage job & update status <ArrowRight size={16} /></Link>
        </div>
        <div className="min-h-[18rem]">{target ? <LiveMap className="h-full min-h-[18rem] rounded-none" customer={target} worker={start} workerLabel="You" /> : <div className="grid h-full place-items-center bg-navy-50 text-sm text-navy-400">No map coordinates</div>}</div>
      </div>
    </div>
  );
}

export default function ProviderHome() {
  const { user, setUser, refresh } = useAuth();
  const { notifications } = useSocket();
  const [toggling, setToggling] = useState(false);
  const bookings = useFetch('/bookings');
  const earnings = useFetch('/providers/me/earnings');
  useSocketEvent('booking:updated', () => { bookings.reload(true); earnings.reload(true); });
  const p = user.provider || {};
  const all = bookings.data?.bookings || [];
  const requests = all.filter((b) => b.status === 'confirmed');
  const active = all.filter((b) => ['assigned', 'on_the_way', 'arrived', 'in_progress'].includes(b.status));
  const recent = all.filter((b) => ['completed', 'cancelled', 'rejected'].includes(b.status)).slice(0, 4);

  const setOnline = async (v) => {
    setToggling(true);
    try { const { data } = await api.patch('/providers/me/availability', { isOnline: v }); setUser((u) => ({ ...u, provider: { ...u.provider, ...data.user.provider } })); toast.success(v ? 'You are online – requests can reach you' : 'You are offline'); }
    catch (e) { toast.error(parseError(e).message); } finally { setToggling(false); }
  };
  useEffect(() => { refresh(); }, []); // eslint-disable-line

  return (
    <div className="space-y-8">
      <motion.div {...fade} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-700 to-teal-600 p-6 text-white sm:p-8">
        <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-teal-300/20 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4"><Avatar user={user} size={64} /><div><p className="text-sm text-navy-200">Professional dashboard</p><h1 className="text-2xl font-bold sm:text-3xl">{user.name}</h1><p className="mt-1 flex items-center gap-3 text-xs text-navy-100"><span className="flex items-center gap-1"><Star size={12} className="fill-amber-300 text-amber-300" />{p.rating || 'New'} ({p.reviewCount})</span><span>{p.jobsCompleted} jobs</span></p></div></div>
          <div className="flex items-center gap-4 rounded-2xl bg-white/10 px-5 py-3 backdrop-blur">
            <div><p className="text-xs text-navy-200">Availability</p><p className="flex items-center gap-2 font-semibold"><span className={`h-2.5 w-2.5 rounded-full ${p.isOnline ? 'animate-pulse bg-emerald-400' : 'bg-slate-400'}`} />{p.isOnline ? 'Online' : 'Offline'}</p></div>
            <Toggle checked={!!p.isOnline} disabled={toggling || p.verificationStatus !== 'approved'} onChange={setOnline} />
          </div>
        </div>
      </motion.div>

      {p.verificationStatus !== 'approved' && (
        <div className="flex items-start gap-3 rounded-2xl bg-amber-50 p-4 text-sm text-amber-800"><AlertCircle className="mt-0.5 shrink-0" size={18} /><div><p className="font-semibold">{p.verificationStatus === 'rejected' ? 'Verification was not approved' : 'Verification pending'}</p><p>{p.verificationStatus === 'rejected' ? 'Please contact support or update your profile.' : 'Our team is reviewing your profile. You can go online once approved.'}</p></div></div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label="Today" value={money(earnings.data?.today)} hint="Net earnings" />
        <StatCard icon={Wallet} label="This week" value={money(earnings.data?.week)} tone="from-violet-500 to-blue-600" />
        <StatCard icon={Briefcase} label="Pending requests" value={requests.length} tone="from-amber-400 to-orange-500" />
        <StatCard icon={ShieldCheck} label="Jobs completed" value={p.jobsCompleted || 0} tone="from-emerald-500 to-teal-500" />
      </div>

      {bookings.error && <ErrorState message={bookings.error} onRetry={bookings.reload} />}
      {active.map((b) => <ActiveJob key={b._id} b={b} onRefresh={() => bookings.reload(true)} />)}

      <div className="grid gap-8 xl:grid-cols-2">
        <section>
          <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">Incoming booking requests {requests.length > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-amber-400 px-1.5 text-xs font-bold text-white">{requests.length}</span>}</h2>
          <div className="space-y-3">
            {bookings.loading && <Skeleton className="h-40" />}
            {requests.map((b) => <RequestCard key={b._id} b={b} onAct={() => bookings.reload(true)} />)}
          </div>
          {!bookings.loading && !requests.length && <EmptyState icon={Briefcase} title="No new requests" text={p.isOnline ? 'You are online. New requests will pop up here instantly.' : 'Go online to start receiving booking requests.'} />}
        </section>
        <section className="space-y-8">
          <div>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Recent bookings</h2><Link to="/provider/bookings" className="text-sm font-semibold text-teal-600">See all</Link></div>
            <div className="space-y-3">{recent.map((b) => <BookingRow key={b._id} b={b} base="/provider" viewer="provider" />)}</div>
            {!recent.length && !bookings.loading && <EmptyState title="No history yet" />}
          </div>
          <div>
            <h2 className="mb-4 text-lg font-bold">Notifications</h2>
            <div className="card divide-y divide-navy-50">{notifications.slice(0, 4).map((n) => <div key={n._id} className="p-4"><p className="text-sm font-medium">{n.title}</p><p className="text-xs text-navy-400">{n.message}</p><p className="text-[10px] text-navy-300">{timeAgo(n.createdAt)}</p></div>)}{!notifications.length && <p className="p-6 text-center text-sm text-navy-400">Nothing new.</p>}</div>
          </div>
        </section>
      </div>
    </div>
  );
}
