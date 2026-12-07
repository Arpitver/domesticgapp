import { forwardRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Home, Loader2, Star, X, Inbox, AlertTriangle, Zap, Droplets, Sparkles, Snowflake, Hammer, PaintRoller, WashingMachine, Bug, Wrench, Wifi, Truck, Scissors, Lightbulb, Sofa, Car, Flower2 } from 'lucide-react';

const SERVICE_ICON_MAP = { Zap, Droplets, Sparkles, Snowflake, Hammer, PaintRoller, WashingMachine, Bug, Wrench, Wifi, Truck, Scissors, Lightbulb, Sofa, Car, Flower2 };
import { cx, STATUS_META } from '../../lib/utils';
import { assetUrl } from '../../lib/api';

/* ------------------------------- Logo ------------------------------- */
export function Logo({ light = false, to = '/', className }) {
  return (
    <Link to={to} className={cx('flex items-center gap-2.5', className)}>
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-teal-500 shadow-glow">
        <Home size={18} className="text-white" strokeWidth={2.4} />
      </span>
      <span className={cx('text-lg font-bold tracking-tight', light ? 'text-white' : 'text-navy-900')}>
        Domestic<span className="text-teal-500">-Gap</span>
      </span>
    </Link>
  );
}

/* ------------------------------- Icons ------------------------------- */
export function ServiceIcon({ name, size = 22, className }) {
  const I = SERVICE_ICON_MAP[name] || Wrench;
  return <I size={size} className={className} />;
}
export const SERVICE_COLORS = {
  amber: 'from-amber-400 to-orange-500', sky: 'from-sky-400 to-blue-600', teal: 'from-teal-400 to-emerald-600',
  cyan: 'from-cyan-400 to-sky-600', orange: 'from-orange-400 to-rose-500', violet: 'from-violet-400 to-fuchsia-600',
  indigo: 'from-indigo-400 to-blue-700', rose: 'from-rose-400 to-red-600',
};

/* ------------------------------- Avatar ------------------------------- */
export function Avatar({ user, size = 44, className }) {
  const src = assetUrl(user?.avatar);
  const initials = (user?.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase();
  const hue = [...(user?.name || 'x')].reduce((a, c) => a + c.charCodeAt(0), 0) % 4;
  const grads = ['from-blue-500 to-teal-400', 'from-navy-600 to-blue-400', 'from-teal-500 to-emerald-400', 'from-indigo-500 to-sky-400'];
  return src ? (
    <img src={src} alt={user?.name} style={{ width: size, height: size }} className={cx('shrink-0 rounded-full object-cover ring-2 ring-white', className)} />
  ) : (
    <span style={{ width: size, height: size, fontSize: size * 0.36 }} className={cx('grid shrink-0 place-items-center rounded-full bg-gradient-to-br font-semibold text-white ring-2 ring-white', grads[hue], className)}>
      {initials}
    </span>
  );
}

/* ------------------------------- Stars ------------------------------- */
export function Stars({ value = 0, size = 14, onChange }) {
  return (
    <span className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i} size={size}
          onClick={onChange ? () => onChange(i) : undefined}
          className={cx(i <= Math.round(value) ? 'fill-amber-400 text-amber-400' : 'text-navy-200', onChange && 'cursor-pointer transition hover:scale-125')}
        />
      ))}
    </span>
  );
}

/* ------------------------------- Badges ------------------------------- */
export function StatusBadge({ status }) {
  const m = STATUS_META[status] || STATUS_META.confirmed;
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1', m.tone)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', m.dot, ['on_the_way', 'in_progress'].includes(status) && 'animate-pulse')} />
      {m.short}
    </span>
  );
}
export function AvailabilityBadge({ status }) {
  const map = {
    available: ['Available now', 'bg-emerald-50 text-emerald-700 ring-emerald-200', 'bg-emerald-500'],
    busy: ['Busy', 'bg-amber-50 text-amber-700 ring-amber-200', 'bg-amber-500'],
    offline: ['Offline', 'bg-slate-100 text-slate-500 ring-slate-200', 'bg-slate-400'],
  };
  const [label, tone, dot] = map[status] || map.offline;
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1', tone)}>
      <span className={cx('h-1.5 w-1.5 rounded-full', dot)} />{label}
    </span>
  );
}
export const Pill = ({ children, className }) => (
  <span className={cx('inline-flex items-center gap-1 rounded-full bg-navy-50 px-2.5 py-1 text-xs font-medium text-navy-600', className)}>{children}</span>
);

/* ------------------------------- Feedback states ------------------------------- */
export const Spinner = ({ className }) => <Loader2 className={cx('animate-spin', className)} size={18} />;
export const Skeleton = ({ className }) => <div className={cx('skeleton', className)} />;
export function PageLoader() {
  return (
    <div className="grid min-h-[40vh] place-items-center text-teal-500"><Loader2 className="animate-spin" size={32} /></div>
  );
}
export function EmptyState({ icon: Icon = Inbox, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-navy-100 bg-navy-50/40 px-6 py-12 text-center">
      <span className="mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-white text-teal-500 shadow-card"><Icon size={26} /></span>
      <h3 className="font-semibold text-navy-800">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm text-navy-400">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center rounded-2xl border border-rose-100 bg-rose-50/60 px-6 py-10 text-center">
      <AlertTriangle className="mb-3 text-rose-500" size={28} />
      <p className="text-sm font-medium text-rose-700">{message}</p>
      {onRetry && <button onClick={onRetry} className="btn-outline mt-4">Try again</button>}
    </div>
  );
}

/* ------------------------------- Form fields ------------------------------- */
export const Field = forwardRef(function Field({ label, error, icon: Icon, className, as = 'input', children, ...props }, ref) {
  const Tag = as;
  return (
    <div className={className}>
      {label && <label className="label">{label}</label>}
      <div className="relative">
        {Icon && <Icon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" />}
        <Tag ref={ref} className={cx('input', Icon && 'pl-10', error && 'input-error', as === 'textarea' && 'min-h-[90px] resize-y')} {...props}>{children}</Tag>
      </div>
      {error && <p className="mt-1 text-xs font-medium text-rose-500">{error}</p>}
    </div>
  );
});

export function Toggle({ checked, onChange, disabled }) {
  return (
    <button
      type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
      className={cx('relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-50', checked ? 'bg-gradient-to-r from-blue-600 to-teal-500' : 'bg-navy-100')}
    >
      <span className={cx('absolute top-1 h-5 w-5 rounded-full bg-white shadow transition-all', checked ? 'left-6' : 'left-1')} />
    </button>
  );
}

/* ------------------------------- Modal ------------------------------- */
export function Modal({ open, onClose, title, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const esc = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[2000] grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            initial={{ y: 24, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: 24, scale: 0.97, opacity: 0 }}
            className={cx('card relative max-h-[90vh] w-full overflow-y-auto p-6 shadow-lift', wide ? 'max-w-2xl' : 'max-w-md')}
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold">{title}</h3>
              <button onClick={onClose} className="rounded-lg p-1.5 text-navy-400 hover:bg-navy-50"><X size={18} /></button>
            </div>
            {children}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ------------------------------- Layout bits ------------------------------- */
export function PageHeader({ title, subtitle, action }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-navy-400">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

export function StatCard({ icon: Icon, label, value, hint, tone = 'from-blue-600 to-teal-500' }) {
  return (
    <motion.div whileHover={{ y: -3 }} className="card flex items-center gap-4 p-5">
      <span className={cx('grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-glow', tone)}><Icon size={22} /></span>
      <div className="min-w-0">
        <p className="truncate text-xs font-semibold uppercase tracking-wide text-navy-400">{label}</p>
        <p className="text-2xl font-bold leading-tight">{value}</p>
        {hint && <p className="text-xs text-navy-400">{hint}</p>}
      </div>
    </motion.div>
  );
}

export const fade = { initial: { opacity: 0, y: 16 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.4 } };
