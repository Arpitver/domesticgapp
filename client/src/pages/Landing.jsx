import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, BadgeCheck, CalendarCheck, Clock, Headphones, LocateFixed, MapPin, Navigation, Phone, Quote, Search, ShieldCheck, Star, UserCheck, Users, Wrench } from 'lucide-react';
import { Stars, ServiceIcon, SERVICE_COLORS, Skeleton } from '../components/ui';
import { useFetch } from '../lib/hooks';
import { getPosition, reverseGeocode } from '../lib/utils';
import toast from 'react-hot-toast';

const reveal = { initial: { opacity: 0, y: 28 }, whileInView: { opacity: 1, y: 0 }, viewport: { once: true, margin: '-60px' }, transition: { duration: 0.55 } };

/* ------------------------------ Hero visual ------------------------------ */
function HeroVisual() {
  return (
    <div className="relative mx-auto h-[460px] w-full max-w-lg sm:h-[520px]">
      <div className="absolute inset-4 rounded-[2.5rem] bg-gradient-to-br from-navy-900 via-navy-700 to-blue-600" />
      <div className="absolute inset-4 overflow-hidden rounded-[2.5rem]">
        <svg viewBox="0 0 400 480" className="absolute inset-0 h-full w-full opacity-30" preserveAspectRatio="xMidYMid slice">
          <g stroke="#fff" strokeWidth="1" fill="none"><path d="M-10 120 C100 90 160 190 410 140" /><path d="M-10 260 C120 240 220 340 410 300" /><path d="M90 -10 C70 140 150 260 120 490" /><path d="M260 -10 C300 120 230 300 300 490" /></g>
        </svg>
        <div className="absolute -right-10 -top-10 h-52 w-52 rounded-full bg-teal-400/30 blur-3xl" />
        {/* House */}
        <svg viewBox="0 0 200 170" className="absolute bottom-6 left-1/2 w-72 -translate-x-1/2 drop-shadow-2xl">
          <path d="M20 85 100 20l80 65v70a8 8 0 0 1-8 8H28a8 8 0 0 1-8-8Z" fill="#fff" />
          <path d="M10 88 100 12l90 76" stroke="#14B8A6" strokeWidth="10" strokeLinecap="round" fill="none" />
          <rect x="82" y="100" width="36" height="63" rx="6" fill="#0B1F3A" /><circle cx="110" cy="132" r="2.5" fill="#14B8A6" />
          <rect x="35" y="98" width="30" height="28" rx="5" fill="#DCE6F5" /><rect x="135" y="98" width="30" height="28" rx="5" fill="#DCE6F5" />
        </svg>
      </div>

      <motion.div animate={{ y: [0, -10, 0] }} transition={{ duration: 5, repeat: Infinity }} className="card absolute left-0 top-10 w-60 p-4 shadow-lift">
        <div className="flex items-center gap-3">
          <span className="relative grid h-11 w-11 place-items-center rounded-full bg-gradient-to-br from-teal-400 to-blue-600 font-semibold text-white">RS<span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" /></span>
          <div><p className="text-sm font-semibold">Rahul Sharma</p><p className="text-xs text-navy-400">Electrician · 4.8 ★</p></div>
        </div>
        <div className="mt-3 flex items-center justify-between rounded-xl bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-700"><span className="flex items-center gap-1.5"><Navigation size={13} />On the way</span><span>ETA 8 min</span></div>
      </motion.div>

      <motion.div animate={{ y: [0, 10, 0] }} transition={{ duration: 6, repeat: Infinity }} className="card absolute -right-2 bottom-24 w-52 p-4 shadow-lift sm:right-0">
        <div className="flex items-center gap-2 text-sm font-semibold"><ShieldCheck className="text-teal-500" size={18} />Verified Pro</div>
        <p className="mt-1 text-xs text-navy-400">Background-checked & rated by 120+ customers</p>
      </motion.div>

      <motion.div animate={{ y: [0, -8, 0] }} transition={{ duration: 7, repeat: Infinity }} className="absolute right-6 top-24 grid h-14 w-14 place-items-center rounded-2xl bg-white shadow-lift"><Wrench className="text-blue-600" /></motion.div>
    </div>
  );
}

/* ------------------------------ Hero ------------------------------ */
function Hero() {
  const nav = useNavigate();
  const [loc, setLoc] = useState('');
  const [q, setQ] = useState('');
  const [locating, setLocating] = useState(false);
  const locate = async () => {
    setLocating(true);
    try { const p = await getPosition(); setLoc((await reverseGeocode(p.lat, p.lng)).split(',').slice(0, 3).join(',')); }
    catch { toast.error('Could not detect your location. Please type it in.'); }
    finally { setLocating(false); }
  };
  const submit = (e) => { e.preventDefault(); nav(`/services?q=${encodeURIComponent(q)}&loc=${encodeURIComponent(loc)}`); };
  return (
    <section className="relative overflow-hidden bg-gradient-to-b from-navy-50/70 via-white to-white">
      <div className="pointer-events-none absolute -left-32 top-0 h-96 w-96 rounded-full bg-teal-200/40 blur-3xl" />
      <div className="section grid items-center gap-12 pb-20 pt-10 lg:grid-cols-2 lg:pt-16">
        <motion.div initial={{ opacity: 0, x: -30 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.6 }}>
          <span className="inline-flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-teal-700 shadow-card ring-1 ring-teal-100"><span className="h-2 w-2 animate-pulse rounded-full bg-teal-500" />2,400+ professionals online now</span>
          <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] sm:text-5xl lg:text-6xl">Your Home Deserves the <span className="gradient-text">Best Care.</span></h1>
          <p className="mt-5 max-w-xl text-lg text-navy-500">Find trusted professionals near you for all your home service needs.</p>

          <form onSubmit={submit} className="mt-8 grid gap-2 rounded-2xl border border-navy-50 bg-white p-2 shadow-lift sm:grid-cols-[1fr_1fr_auto]">
            <div className="relative"><MapPin size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-500" /><input value={loc} onChange={(e) => setLoc(e.target.value)} placeholder="Your location" className="w-full rounded-xl bg-transparent py-3 pl-10 pr-9 text-sm outline-none placeholder:text-navy-300 focus:bg-navy-50" /><button type="button" onClick={locate} title="Use my location" className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-navy-300 hover:text-teal-600"><LocateFixed size={16} className={locating ? 'animate-spin' : ''} /></button></div>
            <div className="relative"><Search size={17} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-teal-500" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="What do you need? e.g. plumber" className="w-full rounded-xl bg-transparent py-3 pl-10 pr-3 text-sm outline-none placeholder:text-navy-300 focus:bg-navy-50" /></div>
            <button className="btn-primary px-6 py-3">Find Services <ArrowRight size={16} /></button>
          </form>

          <div className="mt-7 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-navy-600">
            {[[BadgeCheck, 'Verified Professionals'], [ShieldCheck, 'Secure Booking'], [Navigation, 'Real-Time Tracking']].map(([I, t]) => (
              <span key={t} className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-50 text-teal-600"><I size={16} /></span>{t}</span>
            ))}
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }}><HeroVisual /></motion.div>
      </div>
    </section>
  );
}

/* ------------------------------ Popular services ------------------------------ */
function PopularServices() {
  const { data, loading } = useFetch('/services');
  const items = data?.services || [];
  return (
    <section className="section py-20">
      <motion.div {...reveal} className="mb-10 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-sm font-semibold uppercase tracking-wider text-teal-600">Popular services</p><h2 className="mt-2 text-3xl font-bold sm:text-4xl">Everything your home needs</h2></div>
        <Link to="/services" className="btn-outline">View all services <ArrowRight size={16} /></Link>
      </motion.div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {loading && Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-52" />)}
        {items.map((s, i) => (
          <motion.div key={s._id} {...reveal} transition={{ duration: 0.45, delay: (i % 4) * 0.07 }}>
            <Link to={`/app/book?service=${s._id}`} state={{ from: `/app/book?service=${s._id}` }} className="card group relative block overflow-hidden p-5 transition hover:-translate-y-1.5 hover:shadow-lift">
              <div className={`absolute -right-8 -top-8 h-28 w-28 rounded-full bg-gradient-to-br ${SERVICE_COLORS[s.color] || SERVICE_COLORS.teal} opacity-15 transition-all group-hover:scale-150`} />
              <span className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${SERVICE_COLORS[s.color] || SERVICE_COLORS.teal}`}><ServiceIcon name={s.icon} size={26} /></span>
              <h3 className="mt-5 text-lg font-semibold">{s.name}</h3>
              <p className="mt-1 line-clamp-2 text-sm text-navy-400">{s.description}</p>
              <div className="mt-4 flex items-center justify-between text-sm"><span className="font-semibold text-navy-700">from ₹{s.basePrice}</span><span className="flex items-center gap-1 font-medium text-teal-600 transition group-hover:gap-2">Book <ArrowRight size={14} /></span></div>
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------ How it works ------------------------------ */
function HowItWorks() {
  const steps = [
    [Search, 'Choose Your Service', 'Pick from electricians, plumbers, cleaners and more.'],
    [Users, 'Find Nearby Professionals', 'See verified pros around you with ratings and distance.'],
    [CalendarCheck, 'Book Your Service', 'Choose a time that suits you and confirm in seconds.'],
    [Navigation, 'Track Your Worker Live', 'Watch your professional arrive in real time on the map.'],
  ];
  return (
    <section id="how-it-works" className="bg-navy-900 py-20 text-white">
      <div className="section">
        <motion.div {...reveal} className="mx-auto max-w-2xl text-center"><p className="text-sm font-semibold uppercase tracking-wider text-teal-300">How it works</p><h2 className="mt-2 text-3xl font-bold sm:text-4xl">Home services in four easy steps</h2></motion.div>
        <div className="relative mt-14 grid gap-8 md:grid-cols-4">
          <div className="absolute left-[12%] right-[12%] top-8 hidden h-px bg-gradient-to-r from-transparent via-teal-400/60 to-transparent md:block" />
          {steps.map(([I, t, d], i) => (
            <motion.div key={t} {...reveal} transition={{ duration: 0.5, delay: i * 0.1 }} className="relative text-center">
              <span className="relative mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-blue-600 to-teal-500 shadow-glow"><I size={26} /><span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-white text-xs font-bold text-navy-900">{i + 1}</span></span>
              <h3 className="mt-5 text-lg font-semibold">{t}</h3><p className="mt-2 text-sm text-navy-200">{d}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------ Why choose ------------------------------ */
function Why() {
  const items = [
    [UserCheck, 'Verified Service Providers', 'Every professional is reviewed and approved by our team.'],
    [MapPin, 'Nearby Professionals', 'Find skilled help within minutes of your doorstep.'],
    [Navigation, 'Real-Time Tracking', 'Live location and ETA from the moment they set off.'],
    [CalendarCheck, 'Easy Booking Management', 'Reschedule, cancel and review — all from one dashboard.'],
    [ShieldCheck, 'Secure User Experience', 'Encrypted accounts and role-based protection of your data.'],
    [Headphones, 'Friendly Support', 'We are here to help whenever something needs fixing.'],
  ];
  return (
    <section className="section py-20">
      <motion.div {...reveal} className="mx-auto max-w-2xl text-center"><p className="text-sm font-semibold uppercase tracking-wider text-teal-600">Why Domestic-Gap</p><h2 className="mt-2 text-3xl font-bold sm:text-4xl">Built on trust, powered by technology</h2></motion.div>
      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {items.map(([I, t, d], i) => (
          <motion.div key={t} {...reveal} transition={{ duration: 0.45, delay: (i % 3) * 0.08 }} className="card p-6 transition hover:-translate-y-1 hover:shadow-lift">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-blue-50 to-teal-50 text-teal-600"><I size={22} /></span>
            <h3 className="mt-4 font-semibold">{t}</h3><p className="mt-1.5 text-sm text-navy-400">{d}</p>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ------------------------------ Stats + testimonials + CTA ------------------------------ */
function Stats() {
  const s = [['50K+', 'Happy customers'], ['2,400+', 'Verified professionals'], ['120K+', 'Jobs completed'], ['4.8', 'Average rating']];
  return (
    <section className="section">
      <div className="grid grid-cols-2 gap-6 rounded-3xl bg-gradient-to-r from-blue-600 to-teal-500 p-8 text-center text-white shadow-glow md:grid-cols-4 md:p-12">
        {s.map(([n, l], i) => (<motion.div key={l} {...reveal} transition={{ delay: i * 0.08 }}><p className="text-3xl font-extrabold sm:text-4xl">{n}</p><p className="mt-1 text-sm text-white/80">{l}</p></motion.div>))}
      </div>
    </section>
  );
}

function Testimonials() {
  const t = [
    ['Ananya Iyer', 'Indiranagar', 'The electrician arrived exactly when the tracker said. Watching him on the map was a game-changer.', 5],
    ['Rohit Malhotra', 'Koramangala', 'Booked a deep clean in under two minutes. Spotless result and a super polite team.', 5],
    ['Sana Qureshi', 'HSR Layout', 'Verified pros and transparent pricing. My AC was fixed the same afternoon.', 4.5],
  ];
  return (
    <section className="section py-20">
      <motion.div {...reveal} className="mx-auto max-w-2xl text-center"><p className="text-sm font-semibold uppercase tracking-wider text-teal-600">Testimonials</p><h2 className="mt-2 text-3xl font-bold sm:text-4xl">Loved by homeowners</h2></motion.div>
      <div className="mt-12 grid gap-5 md:grid-cols-3">
        {t.map(([n, a, q, r], i) => (
          <motion.figure key={n} {...reveal} transition={{ delay: i * 0.1 }} className="card relative p-6">
            <Quote className="absolute right-5 top-5 text-teal-100" size={40} />
            <Stars value={r} size={16} />
            <blockquote className="mt-4 text-sm leading-relaxed text-navy-600">“{q}”</blockquote>
            <figcaption className="mt-5 flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-navy-600 to-teal-400 text-sm font-semibold text-white">{n[0]}</span><span><span className="block text-sm font-semibold">{n}</span><span className="text-xs text-navy-400">{a}, Bengaluru</span></span></figcaption>
          </motion.figure>
        ))}
      </div>
    </section>
  );
}

function CTABanners() {
  return (
    <section className="section pb-20">
      <div className="grid gap-5 lg:grid-cols-2">
        <motion.div {...reveal} className="relative overflow-hidden rounded-3xl bg-navy-900 p-8 text-white sm:p-10">
          <div className="absolute -right-10 -top-10 h-48 w-48 rounded-full bg-teal-400/25 blur-2xl" />
          <h3 className="text-2xl font-bold">Need something fixed today?</h3><p className="mt-2 max-w-sm text-sm text-navy-200">Book a verified professional and track them live to your door.</p>
          <Link to="/app/book" state={{ from: '/app/book' }} className="btn-primary mt-6">Book a Service <ArrowRight size={16} /></Link>
        </motion.div>
        <motion.div {...reveal} transition={{ delay: 0.1 }} className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-teal-500 to-blue-600 p-8 text-white sm:p-10">
          <div className="absolute -bottom-12 -right-6 h-48 w-48 rounded-full bg-white/10" />
          <h3 className="text-2xl font-bold">Are you a skilled professional?</h3><p className="mt-2 max-w-sm text-sm text-white/85">Join Domestic-Gap, set your own availability and grow your earnings.</p>
          <Link to="/register?role=provider" className="btn mt-6 bg-white text-navy-900 hover:bg-navy-50">Become a Professional <ArrowRight size={16} /></Link>
        </motion.div>
      </div>
    </section>
  );
}

export default function Landing() {
  return (<><Hero /><PopularServices /><HowItWorks /><Why /><Stats /><Testimonials /><CTABanners /></>);
}
