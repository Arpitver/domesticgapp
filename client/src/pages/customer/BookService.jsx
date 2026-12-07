import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { ArrowLeft, ArrowRight, Check, CalendarDays, CreditCard, Crosshair, MapPin, Search, Wallet, Zap } from 'lucide-react';
import { api, parseError } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { useFetch } from '../../lib/hooks';
import LiveMap from '../../components/map/LiveMap';
import { WorkerCard } from '../../components/BookingParts';
import { Avatar, EmptyState, ErrorState, Field, PageHeader, ServiceIcon, SERVICE_COLORS, Skeleton, Spinner, Stars } from '../../components/ui';
import { cx, DEFAULT_CENTER, fmtDate, geocode, getPosition, money, reverseGeocode } from '../../lib/utils';

const STEPS = ['Service', 'Location', 'Date & Time', 'Professional', 'Confirm'];
const SLOTS = ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'];
const pad = (n) => String(n).padStart(2, '0');
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const slotLabel = (s) => { const [h, m] = s.split(':'); const hr = Number(h); return `${hr % 12 || 12}:${m} ${hr < 12 ? 'AM' : 'PM'}`; };

export default function BookService() {
  const nav = useNavigate();
  const { user } = useAuth();
  const [sp] = useSearchParams();
  const [step, setStep] = useState(0);
  const [service, setService] = useState(null);
  const [place, setPlace] = useState({ line: '', lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng, set: false });
  const [date, setDate] = useState(todayStr());
  const [slot, setSlot] = useState('');
  const [worker, setWorker] = useState(null);
  const [notes, setNotes] = useState('');
  const [payment, setPayment] = useState('cash');
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  const services = useFetch('/services');
  useEffect(() => {
    const id = sp.get('service');
    if (id && services.data && !service) {
      const found = services.data.services.find((s) => s._id === id);
      if (found) { setService(found); setStep(1); }
    }
  }, [services.data]); // eslint-disable-line

  const scheduledAt = useMemo(() => (slot ? new Date(`${date}T${slot}:00`) : null), [date, slot]);

  const go = (n) => { setErrors({}); setStep(n); window.scrollTo({ top: 0, behavior: 'smooth' }); };
  const next = () => {
    const er = {};
    if (step === 0 && !service) er.service = 'Select a service to continue';
    if (step === 1 && place.line.trim().length < 4) er.line = 'Enter or pin your service address';
    if (step === 2) {
      if (!slot) er.slot = 'Choose a time slot';
      else if (scheduledAt < new Date()) er.slot = 'That time has already passed';
    }
    setErrors(er);
    if (!Object.keys(er).length) go(step + 1);
  };

  const confirm = async () => {
    setSubmitting(true);
    try {
      const { data } = await api.post('/bookings', {
        providerId: worker._id, serviceId: service._id, scheduledAt: scheduledAt.toISOString(), notes, paymentMethod: payment,
        address: { line: place.line, lat: place.lat, lng: place.lng },
      });
      toast.success('Booking confirmed! 🎉');
      nav(`/app/bookings/${data.booking._id}`, { replace: true });
    } catch (e) {
      const p = parseError(e);
      toast.error(p.message);
      if (/offline|already has a booking/i.test(p.message)) { setWorker(null); go(3); }
    } finally { setSubmitting(false); }
  };

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Book a Service" subtitle="Five quick steps to get a verified professional at your door." />

      {/* Stepper */}
      <div className="card mb-6 p-4 sm:p-5">
        <div className="flex items-center">
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 items-center last:flex-none">
              <button disabled={i >= step} onClick={() => go(i)} className="flex items-center gap-2">
                <span className={cx('grid h-9 w-9 place-items-center rounded-full text-sm font-bold transition', i < step ? 'bg-teal-500 text-white' : i === step ? 'bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-glow' : 'bg-navy-50 text-navy-300')}>{i < step ? <Check size={16} /> : i + 1}</span>
                <span className={cx('hidden text-sm font-medium md:block', i === step ? 'text-navy-900' : 'text-navy-300')}>{s}</span>
              </button>
              {i < STEPS.length - 1 && <div className="mx-2 h-0.5 flex-1 overflow-hidden rounded bg-navy-50 sm:mx-3"><motion.div className="h-full bg-teal-500" initial={false} animate={{ width: i < step ? '100%' : '0%' }} /></div>}
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs font-semibold text-teal-600 md:hidden">Step {step + 1}: {STEPS[step]}</p>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.25 }}>
          {step === 0 && <StepService services={services} value={service} onPick={(s) => { setService(s); setErrors({}); }} error={errors.service} />}
          {step === 1 && <StepLocation place={place} setPlace={setPlace} user={user} error={errors.line} />}
          {step === 2 && <StepDate date={date} setDate={setDate} slot={slot} setSlot={setSlot} error={errors.slot} />}
          {step === 3 && <StepWorkers service={service} place={place} onPick={(w) => { setWorker(w); go(4); }} selected={worker} />}
          {step === 4 && <StepConfirm {...{ service, place, scheduledAt, worker, notes, setNotes, payment, setPayment }} />}
        </motion.div>
      </AnimatePresence>

      <div className="mt-6 flex items-center justify-between">
        <button className="btn-ghost" disabled={step === 0} onClick={() => go(step - 1)}><ArrowLeft size={16} />Back</button>
        {step < 3 && <button className="btn-primary" onClick={next}>Continue <ArrowRight size={16} /></button>}
        {step === 4 && <button className="btn-primary px-8" disabled={submitting} onClick={confirm}>{submitting ? <Spinner /> : <>Confirm Booking <Check size={16} /></>}</button>}
      </div>
    </div>
  );
}

/* ---------------- Step 1 ---------------- */
function StepService({ services, value, onPick, error }) {
  if (services.error) return <ErrorState message={services.error} onRetry={services.reload} />;
  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">What do you need help with?</h2>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {services.loading && Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-36" />)}
        {services.data?.services.map((s) => {
          const on = value?._id === s._id;
          return (
            <button key={s._id} onClick={() => onPick(s)} className={cx('card relative p-4 text-left transition hover:-translate-y-1 hover:shadow-lift', on && 'ring-2 ring-teal-400')}>
              {on && <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-teal-500 text-white"><Check size={14} /></span>}
              <span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br text-white ${SERVICE_COLORS[s.color] || SERVICE_COLORS.teal}`}><ServiceIcon name={s.icon} /></span>
              <p className="mt-3 font-semibold">{s.name}</p><p className="text-xs text-navy-400">from {money(s.basePrice)} · {s.providerCount} pros</p>
            </button>
          );
        })}
      </div>
      {error && <p className="mt-3 text-sm font-medium text-rose-500">{error}</p>}
    </div>
  );
}

/* ---------------- Step 2 ---------------- */
function StepLocation({ place, setPlace, user, error }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);

  const search = async () => {
    if (query.trim().length < 3) return;
    setSearching(true);
    try { const r = await geocode(query); setResults(r); if (!r.length) toast('No matches. Try pinning on the map.', { icon: '📍' }); }
    catch { toast.error('Address search unavailable. Pin your location on the map instead.'); }
    finally { setSearching(false); }
  };
  const choose = (r) => { setPlace({ line: r.label, lat: r.lat, lng: r.lng, set: true }); setResults([]); setQuery(''); };
  const pick = async (p) => { setPlace((x) => ({ ...x, ...p, set: true, line: x.line || 'Locating address…' })); const line = await reverseGeocode(p.lat, p.lng); setPlace((x) => ({ ...x, ...p, line, set: true })); };
  const locate = async () => {
    setLocating(true);
    try { const p = await getPosition(); await pick(p); } catch { toast.error('Location permission denied. Pin it on the map instead.'); } finally { setLocating(false); }
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_1.2fr]">
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Where should the professional come?</h2>
        <div className="flex gap-2">
          <div className="relative flex-1"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" /><input className="input pl-10" placeholder="Search address or landmark" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), search())} /></div>
          <button className="btn-navy" onClick={search} disabled={searching}>{searching ? <Spinner /> : 'Search'}</button>
        </div>
        {!!results.length && <div className="card divide-y divide-navy-50 overflow-hidden">{results.map((r) => <button key={r.label} onClick={() => choose(r)} className="flex w-full gap-2 px-4 py-3 text-left text-sm hover:bg-navy-50"><MapPin size={16} className="mt-0.5 shrink-0 text-teal-500" />{r.label}</button>)}</div>}
        <button className="btn-outline w-full" onClick={locate} disabled={locating}>{locating ? <Spinner /> : <Crosshair size={16} />}Use my current location</button>
        {!!user.addresses?.length && (
          <div><p className="label">Saved addresses</p><div className="flex flex-wrap gap-2">{user.addresses.map((a) => <button key={a._id} onClick={() => setPlace({ line: a.line, lat: a.lat ?? DEFAULT_CENTER.lat, lng: a.lng ?? DEFAULT_CENTER.lng, set: true })} className="rounded-xl border border-navy-100 bg-white px-3 py-2 text-xs font-medium hover:border-teal-400"><b>{a.label}</b> · {a.line.slice(0, 28)}…</button>)}</div></div>
        )}
        <Field as="textarea" label="Full address" placeholder="House no., street, landmark" value={place.line} onChange={(e) => setPlace({ ...place, line: e.target.value })} error={error} />
        <p className="text-xs text-navy-400">Tip: click anywhere on the map to drop the pin precisely on your home.</p>
      </div>
      <LiveMap className="h-80 lg:h-[26rem]" picked={{ lat: place.lat, lng: place.lng }} onPick={pick} fit={false} route={false} />
    </div>
  );
}

/* ---------------- Step 3 ---------------- */
function StepDate({ date, setDate, slot, setSlot, error }) {
  const isToday = date === todayStr();
  const now = new Date();
  const days = Array.from({ length: 7 }, (_, i) => { const d = new Date(Date.now() + i * 864e5); return { v: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, dow: d.toLocaleDateString('en-US', { weekday: 'short' }), dom: d.getDate(), mon: d.toLocaleDateString('en-US', { month: 'short' }) }; });
  const asap = () => { const t = new Date(Date.now() + 45 * 60 * 1000); t.setMinutes(0, 0, 0); t.setHours(t.getHours() + 1); const s = `${pad(t.getHours())}:00`; if (SLOTS.includes(s)) { setDate(todayStr()); setSlot(s); } else toast('No more slots today. Pick tomorrow.', { icon: '🌙' }); };
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-lg font-semibold">When do you need it?</h2><button className="btn-outline" onClick={asap}><Zap size={15} className="text-amber-500" />Earliest available</button></div>
      <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-thin">
        {days.map((d) => (
          <button key={d.v} onClick={() => { setDate(d.v); setSlot(''); }} className={cx('min-w-[4.5rem] rounded-2xl border px-3 py-3 text-center transition', date === d.v ? 'border-transparent bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-glow' : 'border-navy-100 bg-white hover:border-teal-300')}>
            <p className="text-xs opacity-80">{d.dow}</p><p className="text-xl font-bold">{d.dom}</p><p className="text-xs opacity-80">{d.mon}</p>
          </button>
        ))}
        <label className="relative grid min-w-[4.5rem] cursor-pointer place-items-center rounded-2xl border border-dashed border-navy-100 px-3 text-navy-400 hover:border-teal-300"><CalendarDays size={20} /><input type="date" min={todayStr()} value={date} onChange={(e) => { setDate(e.target.value); setSlot(''); }} className="absolute inset-0 cursor-pointer opacity-0" /></label>
      </div>
      <div>
        <p className="label">Available time slots · {fmtDate(date)}</p>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-6">
          {SLOTS.map((s) => {
            const past = isToday && new Date(`${date}T${s}:00`) < now;
            return <button key={s} disabled={past} onClick={() => setSlot(s)} className={cx('rounded-xl border py-2.5 text-sm font-medium transition', slot === s ? 'border-transparent bg-navy-900 text-white' : 'border-navy-100 bg-white hover:border-teal-300', past && 'cursor-not-allowed opacity-30 hover:border-navy-100')}>{slotLabel(s)}</button>;
          })}
        </div>
        {error && <p className="mt-3 text-sm font-medium text-rose-500">{error}</p>}
      </div>
    </div>
  );
}

/* ---------------- Step 4 ---------------- */
function StepWorkers({ service, place, onPick, selected }) {
  const [onlineOnly, setOnlineOnly] = useState(false);
  const { data, loading, error, reload } = useFetch('/providers', { service: service._id, lat: place.lat, lng: place.lng, radius: 100, onlineOnly: onlineOnly ? 1 : 0 });
  const list = data?.providers || [];
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div><h2 className="text-lg font-semibold">Available {service.name} professionals</h2><p className="text-xs text-navy-400">Sorted by availability and distance from your location.</p></div>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium"><input type="checkbox" className="h-4 w-4 accent-teal-500" checked={onlineOnly} onChange={(e) => setOnlineOnly(e.target.checked)} />Online only</label>
      </div>
      {error && <ErrorState message={error} onRetry={reload} />}
      <div className="grid gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          {loading && Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-52" />)}
          {list.map((w) => <WorkerCard key={w._id} w={w} onBook={onPick} selected={selected?._id === w._id} />)}
        </div>
        {!loading && !!list.length && <div className="lg:sticky lg:top-24 lg:self-start"><LiveMap className="h-80 lg:h-[28rem]" customer={{ lat: place.lat, lng: place.lng }} workers={list.map((w) => ({ id: w._id, lat: w.location.lat, lng: w.location.lng, name: w.name, sub: `${w.distanceKm} km away` }))} route={false} /></div>}
      </div>
      {!loading && !error && !list.length && <EmptyState icon={Search} title="No professionals nearby" text="No verified professionals found for this service in your area right now. Try a different time or location." />}
    </div>
  );
}

/* ---------------- Step 5 ---------------- */
function StepConfirm({ service, place, scheduledAt, worker, notes, setNotes, payment, setPayment }) {
  const price = Math.max(service.basePrice, worker.hourlyRate || 0);
  const row = (k, v) => <div className="flex justify-between gap-6 py-2.5 text-sm"><span className="text-navy-400">{k}</span><span className="text-right font-medium">{v}</span></div>;
  return (
    <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
      <div className="card p-5">
        <h2 className="mb-2 text-lg font-semibold">Review your booking</h2>
        <div className="divide-y divide-navy-50">
          {row('Service', service.name)}
          {row('When', scheduledAt.toLocaleString('en-IN', { dateStyle: 'full', timeStyle: 'short' }))}
          {row('Address', place.line)}
          {row('Professional', <span className="inline-flex items-center gap-2"><Avatar user={worker} size={24} />{worker.name} <Stars value={worker.rating} size={11} /></span>)}
        </div>
        <Field as="textarea" className="mt-4" label="Notes for the professional (optional)" placeholder="Gate code, issue details, parking info…" value={notes} onChange={(e) => setNotes(e.target.value)} maxLength={400} />
      </div>
      <div className="space-y-4">
        <div className="card p-5">
          <p className="label">Payment method</p>
          <div className="grid grid-cols-2 gap-2">
            {[['cash', 'Pay after service', Wallet], ['online', 'Pay online', CreditCard]].map(([v, l, I]) => (
              <button key={v} onClick={() => setPayment(v)} className={cx('flex flex-col items-center gap-1 rounded-xl border p-3 text-xs font-semibold transition', payment === v ? 'border-teal-400 bg-teal-50 text-teal-700' : 'border-navy-100 hover:border-teal-300')}><I size={18} />{l}</button>
            ))}
          </div>
          {payment === 'online' && <p className="mt-2 text-xs text-navy-400">Online payments are collected after the job is completed.</p>}
        </div>
        <div className="card bg-gradient-to-br from-navy-900 to-navy-700 p-5 text-white">
          <p className="text-xs uppercase tracking-wide text-navy-200">Estimated total</p>
          <p className="mt-1 text-4xl font-extrabold">{money(price)}</p>
          <p className="mt-1 text-xs text-navy-200">Final price may vary if extra work is needed. No hidden fees.</p>
        </div>
      </div>
    </div>
  );
}
