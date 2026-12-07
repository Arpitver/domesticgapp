import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Bell, CalendarClock, CheckCircle2, History, MapPin, Navigation, Phone, Plus, Search, Star, Wallet } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSocket, useSocketEvent } from '../../context/SocketContext';
import { useBookingLive, useFetch } from '../../lib/hooks';
import LiveMap from '../../components/map/LiveMap';
import { BookingRow, WorkerCard } from '../../components/BookingParts';
import { Avatar, EmptyState, ErrorState, ServiceIcon, SERVICE_COLORS, Skeleton, StatCard, StatusBadge, fade } from '../../components/ui';
import { ACTIVE_STATUSES, DEFAULT_CENTER, LIVE_STATUSES, STATUS_META, fmtDateTime, getPosition, money, timeAgo } from '../../lib/utils';

function ActiveBooking({ booking, onRefresh }) {
  const [b, setB] = useState(booking);
  useEffect(() => setB(booking), [booking]);
  const live = useBookingLive(booking._id, null, (nb) => { setB(nb); onRefresh(); });
  const prov = b.provider?.provider?.location?.coordinates;
  const pos = live?.lat != null ? { lat: live.lat, lng: live.lng } : prov ? { lat: prov[1], lng: prov[0] } : null;
  const showWorker = LIVE_STATUSES.includes(b.status) && pos;
  return (
    <div className="card overflow-hidden">
      <div className="grid lg:grid-cols-[1fr_1.15fr]">
        <div className="p-5 sm:p-6">
          <div className="flex items-center justify-between"><span className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-teal-600"><span className="h-2 w-2 animate-pulse rounded-full bg-teal-500" />Active booking</span><StatusBadge status={b.status} /></div>
          <h3 className="mt-3 text-xl font-bold">{b.service?.name}</h3>
          <p className="text-sm text-navy-400">{fmtDateTime(b.scheduledAt)}</p>
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-navy-50 p-3">
            <Avatar user={b.provider} size={48} />
            <div className="min-w-0 flex-1"><p className="truncate font-semibold">{b.provider?.name}</p><p className="flex items-center gap-1 text-xs text-navy-400"><Star size={12} className="fill-amber-400 text-amber-400" />{b.provider?.provider?.rating || 'New'}</p></div>
            {b.provider?.phone && <a href={`tel:${b.provider.phone}`} className="grid h-10 w-10 place-items-center rounded-xl bg-white text-teal-600 shadow-card" aria-label="Call"><Phone size={17} /></a>}
          </div>
          {showWorker && live?.etaMinutes != null && (
            <div className="mt-3 flex items-center justify-between rounded-2xl bg-gradient-to-r from-blue-600 to-teal-500 p-4 text-white"><span className="flex items-center gap-2 text-sm font-medium"><Navigation size={16} />Arriving in</span><span className="text-2xl font-extrabold">{live.etaMinutes} min</span></div>
          )}
          <Link to={`/app/bookings/${b._id}`} className="btn-primary mt-4 w-full">Track live <ArrowRight size={16} /></Link>
        </div>
        <div className="min-h-[18rem]">
          {b.address?.lat != null ? <LiveMap className="h-full min-h-[18rem] rounded-none" customer={{ lat: b.address.lat, lng: b.address.lng }} worker={showWorker ? pos : null} workerLabel={b.provider?.name?.split(' ')[0]} /> : <div className="grid h-full place-items-center bg-navy-50 text-sm text-navy-400">Map unavailable</div>}
        </div>
      </div>
    </div>
  );
}

export default function CustomerHome() {
  const { user } = useAuth();
  const nav = useNavigate();
  const { notifications } = useSocket();
  const [q, setQ] = useState('');
  const [pos, setPos] = useState(user.addresses?.[0]?.lat != null ? { lat: user.addresses[0].lat, lng: user.addresses[0].lng } : DEFAULT_CENTER);
  useEffect(() => { getPosition({ timeout: 5000 }).then(setPos).catch(() => {}); }, []);

  const bookings = useFetch('/bookings');
  const services = useFetch('/services');
  const nearby = useFetch('/providers', { lat: pos.lat, lng: pos.lng, radius: 25, onlineOnly: 1 });
  useSocketEvent('booking:updated', () => bookings.reload(true));

  const all = bookings.data?.bookings || [];
  const active = all.find((b) => ['assigned', 'on_the_way', 'arrived', 'in_progress'].includes(b.status)) || all.find((b) => b.status === 'confirmed');
  const upcoming = all.filter((b) => ACTIVE_STATUSES.includes(b.status) && b._id !== active?._id).sort((a, b) => new Date(a.scheduledAt) - new Date(b.scheduledAt));
  const history = all.filter((b) => ['completed', 'cancelled', 'rejected'].includes(b.status)).slice(0, 4);
  const spent = all.filter((b) => b.status === 'completed').reduce((s, b) => s + b.price, 0);
  const matches = useMemo(() => (services.data?.services || []).filter((s) => s.name.toLowerCase().includes(q.toLowerCase())), [services.data, q]);

  return (
    <div className="space-y-8">
      {/* Welcome */}
      <motion.div {...fade} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-navy-900 via-navy-700 to-blue-600 p-6 text-white sm:p-8">
        <div className="absolute -right-10 -top-16 h-64 w-64 rounded-full bg-teal-400/25 blur-3xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4"><Avatar user={user} size={64} /><div><p className="text-sm text-navy-200">Welcome back,</p><h1 className="text-2xl font-bold sm:text-3xl">{user.name}</h1><p className="mt-0.5 flex items-center gap-1 text-xs text-navy-200"><MapPin size={12} />{user.addresses?.[0]?.city || 'Add an address in your profile'}</p></div></div>
          <Link to="/app/book" className="btn bg-white text-navy-900 hover:bg-navy-50"><Plus size={16} />New booking</Link>
        </div>
        <div className="relative mt-6 flex max-w-xl items-center gap-2 rounded-2xl bg-white p-1.5 shadow-lift">
          <Search size={17} className="ml-3 text-teal-500" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search services — plumber, cleaning, AC…" className="flex-1 bg-transparent px-2 py-2.5 text-sm text-navy-900 outline-none placeholder:text-navy-300" />
        </div>
        {q && (<div className="relative mt-3 flex flex-wrap gap-2">{matches.map((s) => <button key={s._id} onClick={() => nav(`/app/book?service=${s._id}`)} className="rounded-full bg-white/15 px-3.5 py-1.5 text-xs font-semibold backdrop-blur hover:bg-white/25">{s.name}</button>)}{!matches.length && <span className="text-xs text-navy-200">No services match “{q}”.</span>}</div>)}
      </motion.div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={CalendarClock} label="Upcoming" value={all.filter((b) => ACTIVE_STATUSES.includes(b.status)).length} hint="Scheduled bookings" />
        <StatCard icon={CheckCircle2} label="Completed" value={all.filter((b) => b.status === 'completed').length} tone="from-emerald-500 to-teal-500" />
        <StatCard icon={Wallet} label="Total spent" value={money(spent)} tone="from-violet-500 to-blue-600" />
        <StatCard icon={Bell} label="Unread alerts" value={notifications.filter((n) => !n.read).length} tone="from-amber-400 to-orange-500" />
      </div>

      {/* Active */}
      {bookings.loading ? <Skeleton className="h-72" /> : bookings.error ? <ErrorState message={bookings.error} onRetry={bookings.reload} /> : active ? <ActiveBooking booking={active} onRefresh={() => bookings.reload(true)} /> : (
        <EmptyState icon={Navigation} title="No active booking" text="When you book a service you'll be able to watch your professional arrive live right here." action={<Link to="/app/book" className="btn-primary">Book a service</Link>} />
      )}

      <div className="grid gap-8 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-8">
          {/* Nearby workers */}
          <section>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Nearby available professionals</h2><Link to="/app/book" className="text-sm font-semibold text-teal-600">Book one →</Link></div>
            {nearby.error && <ErrorState message={nearby.error} onRetry={nearby.reload} />}
            <div className="grid gap-4 md:grid-cols-2">
              {nearby.loading && [0, 1].map((i) => <Skeleton key={i} className="h-48" />)}
              {nearby.data?.providers.slice(0, 4).map((w) => (<Link key={w._id} to={`/app/book?service=${w.category?._id}`}><WorkerCard w={w} compact /></Link>))}
            </div>
            {!nearby.loading && !nearby.error && !nearby.data?.providers.length && <EmptyState icon={MapPin} title="No professionals online nearby" text="Check back soon — professionals go online throughout the day." />}
          </section>

          {/* Popular */}
          <section>
            <h2 className="mb-4 text-lg font-bold">Quick book</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {services.data?.services.slice(0, 8).map((s) => (
                <Link key={s._id} to={`/app/book?service=${s._id}`} className="card flex flex-col items-center gap-2 p-4 text-center transition hover:-translate-y-1 hover:shadow-lift">
                  <span className={`grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br text-white ${SERVICE_COLORS[s.color] || SERVICE_COLORS.teal}`}><ServiceIcon name={s.icon} size={20} /></span>
                  <span className="text-xs font-semibold">{s.name}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-8">
          <section>
            <h2 className="mb-4 text-lg font-bold">Upcoming appointments</h2>
            <div className="space-y-3">{upcoming.slice(0, 3).map((b) => <BookingRow key={b._id} b={b} base="/app" viewer="customer" />)}</div>
            {!upcoming.length && !bookings.loading && <EmptyState icon={CalendarClock} title="Nothing scheduled" text="Your upcoming appointments appear here." />}
          </section>
          <section>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Booking history</h2><Link to="/app/bookings" className="text-sm font-semibold text-teal-600">See all</Link></div>
            <div className="space-y-3">{history.map((b) => <BookingRow key={b._id} b={b} base="/app" viewer="customer" />)}</div>
            {!history.length && !bookings.loading && <EmptyState icon={History} title="No history yet" />}
          </section>
          <section>
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">Notifications</h2><Link to="/app/notifications" className="text-sm font-semibold text-teal-600">View all</Link></div>
            <div className="card divide-y divide-navy-50">
              {notifications.slice(0, 4).map((n) => <div key={n._id} className="flex gap-3 p-4"><span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.read ? 'bg-navy-100' : 'bg-teal-500'}`} /><div><p className="text-sm font-medium">{n.title}</p><p className="text-xs text-navy-400">{n.message}</p><p className="mt-0.5 text-[10px] text-navy-300">{timeAgo(n.createdAt)}</p></div></div>)}
              {!notifications.length && <p className="p-6 text-center text-sm text-navy-400">No notifications yet.</p>}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
