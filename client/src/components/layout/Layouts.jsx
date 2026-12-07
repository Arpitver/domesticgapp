import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, CalendarClock, CheckCheck, History, Home, LayoutDashboard, LogOut, Menu, Search, Settings, ShieldCheck, Users, Wallet, Wrench, X, BarChart3, ClipboardList, Briefcase, UserCircle } from 'lucide-react';
import { useAuth, homeFor } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { Avatar, Logo, PageLoader } from '../ui';
import { cx, timeAgo } from '../../lib/utils';

/* ---------------------------- Route guard ---------------------------- */
export function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" state={{ from: loc.pathname + loc.search }} replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to={homeFor(user.role)} replace />;
  return <Outlet />;
}

/* ---------------------------- Public navbar ---------------------------- */
export function Navbar() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const loc = useLocation();
  useEffect(() => { const f = () => setScrolled(scrollY > 12); f(); addEventListener('scroll', f); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => setOpen(false), [loc.pathname, loc.hash]);
  const links = [
    ['Home', '/'], ['Explore Services', '/services'], ['How It Works', '/#how-it-works'], ['Become a Professional', '/register?role=provider'],
  ];
  const bookTo = user ? (user.role === 'customer' ? '/app/book' : homeFor(user.role)) : '/login';
  return (
    <header className={cx('sticky top-0 z-50 transition-all', scrolled ? 'border-b border-navy-50 bg-white/85 backdrop-blur-xl' : 'bg-transparent')}>
      <div className="section flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav className="hidden items-center gap-1 lg:flex">
          {links.map(([t, to]) => (
            <Link key={t} to={to} className="rounded-lg px-3.5 py-2 text-sm font-medium text-navy-600 transition hover:bg-navy-50 hover:text-navy-900">{t}</Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 lg:flex">
          {user ? (
            <Link to={homeFor(user.role)} className="btn-outline"><LayoutDashboard size={16} />Dashboard</Link>
          ) : (
            <>
              <Link to="/login" className="btn-ghost">Login</Link>
              <Link to="/register" className="btn-outline">Sign Up</Link>
            </>
          )}
          <Link to={bookTo} state={!user ? { from: '/app/book' } : undefined} className="btn-primary">Book a Service</Link>
        </div>
        <button className="rounded-lg p-2 text-navy-700 hover:bg-navy-50 lg:hidden" onClick={() => setOpen(!open)} aria-label="Menu">{open ? <X /> : <Menu />}</button>
      </div>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden border-b border-navy-50 bg-white lg:hidden">
            <div className="section flex flex-col gap-1 py-4">
              {links.map(([t, to]) => <Link key={t} to={to} className="rounded-lg px-3 py-3 text-sm font-medium text-navy-700 hover:bg-navy-50">{t}</Link>)}
              <div className="mt-2 grid grid-cols-2 gap-2">
                {user ? <Link to={homeFor(user.role)} className="btn-outline col-span-2">Dashboard</Link> : (<><Link to="/login" className="btn-outline">Login</Link><Link to="/register" className="btn-outline">Sign Up</Link></>)}
                <Link to={bookTo} className="btn-primary col-span-2">Book a Service</Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ---------------------------- Footer ---------------------------- */
export function Footer() {
  const col = (title, items) => (
    <div>
      <h4 className="mb-4 text-sm font-semibold text-white">{title}</h4>
      <ul className="space-y-2.5 text-sm text-navy-200">{items.map(([t, to]) => <li key={t}><Link to={to} className="transition hover:text-teal-300">{t}</Link></li>)}</ul>
    </div>
  );
  return (
    <footer className="bg-navy-950 text-navy-200">
      <div className="section grid gap-10 py-14 md:grid-cols-5">
        <div className="md:col-span-2">
          <Logo light />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-navy-300">Domestic-Gap connects you with verified home service professionals nearby — book in minutes and track your worker live.</p>
        </div>
        {col('Services', [['Electrician', '/services'], ['Plumber', '/services'], ['Home Cleaning', '/services'], ['AC Repair', '/services']])}
        {col('Company', [['How It Works', '/#how-it-works'], ['Become a Professional', '/register?role=provider'], ['Login', '/login'], ['Sign Up', '/register']])}
        {col('Support', [['Help Centre', '/'], ['Safety', '/'], ['Terms', '/'], ['Privacy', '/']])}
      </div>
      <div className="border-t border-white/10 py-5 text-center text-xs text-navy-400">© {new Date().getFullYear()} Domestic-Gap. All rights reserved.</div>
    </footer>
  );
}

export function PublicLayout() {
  const { hash, pathname } = useLocation();
  useEffect(() => {
    if (hash) setTimeout(() => document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' }), 80);
    else scrollTo(0, 0);
  }, [hash, pathname]);
  return (<><Navbar /><main><Outlet /></main><Footer /></>);
}

/* ---------------------------- Notification bell ---------------------------- */
export function NotificationBell({ base }) {
  const { notifications, unread, markAllRead, markRead } = useSocket();
  const [open, setOpen] = useState(false);
  const nav = useNavigate();
  return (
    <div className="relative">
      <button onClick={() => setOpen(!open)} className="relative grid h-10 w-10 place-items-center rounded-xl border border-navy-100 bg-white text-navy-600 transition hover:border-teal-300" aria-label="Notifications">
        <Bell size={18} />
        {unread > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">{unread > 9 ? '9+' : unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <>
            <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
            <motion.div initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }} className="card absolute right-0 z-50 mt-2 w-80 max-w-[calc(100vw-2rem)] overflow-hidden shadow-lift">
              <div className="flex items-center justify-between border-b border-navy-50 px-4 py-3">
                <span className="text-sm font-semibold">Notifications</span>
                <button onClick={markAllRead} className="flex items-center gap-1 text-xs font-medium text-teal-600"><CheckCheck size={14} />Mark all read</button>
              </div>
              <div className="max-h-80 overflow-y-auto scrollbar-thin">
                {notifications.slice(0, 6).map((n) => (
                  <button key={n._id} onClick={() => { markRead(n._id); setOpen(false); if (n.booking) nav(`${base}/bookings/${n.booking}`); }} className={cx('flex w-full gap-3 px-4 py-3 text-left transition hover:bg-navy-50', !n.read && 'bg-teal-50/50')}>
                    <span className={cx('mt-1.5 h-2 w-2 shrink-0 rounded-full', n.read ? 'bg-navy-100' : 'bg-teal-500')} />
                    <span className="min-w-0"><span className="block truncate text-sm font-medium">{n.title}</span><span className="line-clamp-2 text-xs text-navy-400">{n.message}</span><span className="text-[10px] text-navy-300">{timeAgo(n.createdAt)}</span></span>
                  </button>
                ))}
                {!notifications.length && <p className="px-4 py-8 text-center text-sm text-navy-400">You're all caught up 🎉</p>}
              </div>
              <Link to={`${base}/notifications`} onClick={() => setOpen(false)} className="block border-t border-navy-50 py-2.5 text-center text-xs font-semibold text-teal-600 hover:bg-navy-50">View all</Link>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ---------------------------- Dashboard shell ---------------------------- */
const NAVS = {
  customer: [
    ['/app', 'Dashboard', LayoutDashboard, true], ['/app/book', 'Book a Service', Search], ['/app/bookings', 'My Bookings', History],
    ['/app/notifications', 'Notifications', Bell], ['/app/profile', 'Profile & Settings', Settings],
  ],
  provider: [
    ['/provider', 'Dashboard', LayoutDashboard, true], ['/provider/bookings', 'Bookings', ClipboardList], ['/provider/earnings', 'Earnings', Wallet],
    ['/provider/notifications', 'Notifications', Bell], ['/provider/profile', 'Profile & Settings', Settings],
  ],
  admin: [
    ['/admin', 'Overview', BarChart3, true], ['/admin/providers', 'Verification', ShieldCheck], ['/admin/users', 'Users', Users],
    ['/admin/bookings', 'Bookings', CalendarClock], ['/admin/services', 'Categories', Wrench], ['/admin/notifications', 'Notifications', Bell],
  ],
};
const MOBILE_NAV = {
  customer: [['/app', 'Home', Home, true], ['/app/book', 'Book', Search], ['/app/bookings', 'Bookings', History], ['/app/profile', 'Profile', UserCircle]],
  provider: [['/provider', 'Home', Home, true], ['/provider/bookings', 'Jobs', Briefcase], ['/provider/earnings', 'Earnings', Wallet], ['/provider/profile', 'Profile', UserCircle]],
  admin: [['/admin', 'Overview', BarChart3, true], ['/admin/providers', 'Verify', ShieldCheck], ['/admin/users', 'Users', Users], ['/admin/bookings', 'Bookings', CalendarClock]],
};

export function DashboardLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const items = NAVS[user.role];
  const base = homeFor(user.role);
  const roleLabel = { customer: 'Customer', provider: 'Professional', admin: 'Administrator' }[user.role];
  const link = ({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition', isActive ? 'bg-gradient-to-r from-blue-600 to-teal-500 text-white shadow-glow' : 'text-navy-200 hover:bg-white/10 hover:text-white');
  return (
    <div className="min-h-screen bg-navy-50/60">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col bg-navy-900 p-5 lg:flex">
        <Logo light to={base} />
        <div className="mt-8 flex-1 space-y-1">
          {items.map(([to, label, Icon, end]) => (<NavLink key={to} to={to} end={end} className={link}><Icon size={18} />{label}</NavLink>))}
        </div>
        <div className="rounded-2xl bg-white/5 p-3">
          <div className="flex items-center gap-3"><Avatar user={user} size={40} /><div className="min-w-0"><p className="truncate text-sm font-semibold text-white">{user.name}</p><p className="text-xs text-navy-300">{roleLabel}</p></div></div>
          <button onClick={() => { logout(); nav('/'); }} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 py-2 text-xs font-semibold text-white transition hover:bg-rose-500/80"><LogOut size={14} />Log out</button>
        </div>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-navy-50 bg-white/80 px-4 backdrop-blur-xl sm:px-8">
          <div className="lg:hidden"><Logo to={base} /></div>
          <div className="hidden lg:block"><p className="text-sm text-navy-400">Hello, <span className="font-semibold text-navy-800">{user.name.split(' ')[0]}</span> 👋</p></div>
          <div className="flex items-center gap-2">
            <Link to="/" className="btn-ghost hidden sm:inline-flex"><Home size={16} />Website</Link>
            <NotificationBell base={base} />
            <button onClick={() => { logout(); nav('/'); }} className="grid h-10 w-10 place-items-center rounded-xl border border-navy-100 text-navy-500 lg:hidden" aria-label="Log out"><LogOut size={18} /></button>
          </div>
        </header>
        <main className="px-4 pb-28 pt-6 sm:px-8 lg:pb-10"><Outlet /></main>
      </div>

      {/* Mobile bottom nav */}
      <nav className="fixed inset-x-3 bottom-3 z-30 grid grid-cols-4 rounded-2xl border border-navy-50 bg-white/95 p-1.5 shadow-lift backdrop-blur-xl lg:hidden">
        {MOBILE_NAV[user.role].map(([to, label, Icon, end]) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cx('flex flex-col items-center gap-0.5 rounded-xl py-2 text-[11px] font-medium transition', isActive ? 'bg-gradient-to-r from-blue-600 to-teal-500 text-white' : 'text-navy-400')}>
            <Icon size={19} />{label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
