import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import { ArrowLeft, Briefcase, CheckCircle2, Lock, Mail, Phone, ShieldCheck, Sparkles, User, Wrench, Navigation, BadgeCheck } from 'lucide-react';
import { api, parseError } from '../../lib/api';
import { useAuth, homeFor } from '../../context/AuthContext';
import { Field, Logo, Spinner } from '../../components/ui';
import { cx } from '../../lib/utils';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-blue-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 top-1/3 h-96 w-96 rounded-full bg-teal-400/20 blur-3xl" />
        <Logo light />
        <div className="relative max-w-md">
          <h2 className="text-4xl font-extrabold leading-tight">Trusted help for your home, <span className="text-teal-300">on demand.</span></h2>
          <ul className="mt-8 space-y-4 text-navy-100">
            {[[BadgeCheck, 'Verified, background-checked professionals'], [Navigation, 'Watch your worker arrive live on the map'], [ShieldCheck, 'Secure bookings and transparent pricing']].map(([I, t]) => (
              <li key={t} className="flex items-center gap-3"><span className="grid h-9 w-9 place-items-center rounded-xl bg-white/10"><I size={18} className="text-teal-300" /></span>{t}</li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-navy-300">© {new Date().getFullYear()} Domestic-Gap</p>
      </div>
      <div className="flex flex-col px-5 py-8 sm:px-12">
        <div className="mb-8 flex items-center justify-between"><div className="lg:hidden"><Logo /></div><Link to="/" className="ml-auto flex items-center gap-1.5 text-sm font-medium text-navy-400 hover:text-teal-600"><ArrowLeft size={15} />Back to website</Link></div>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="m-auto w-full max-w-md">
          <h1 className="text-3xl font-bold">{title}</h1>
          <p className="mb-8 mt-2 text-sm text-navy-400">{subtitle}</p>
          {children}
          <div className="mt-6 text-center text-sm text-navy-400">{footer}</div>
        </motion.div>
      </div>
    </div>
  );
}

/* ------------------------------ Login ------------------------------ */
export function Login() {
  const { login, user } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const [form, setForm] = useState({ email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (sp.get('expired')) toast.error('Your session expired. Please log in again.'); }, []); // eslint-disable-line
  useEffect(() => {
    if (!user) return;
    const from = loc.state?.from;
    nav(from && from.startsWith(homeFor(user.role)) ? from : homeFor(user.role), { replace: true });
  }, [user]); // eslint-disable-line

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (!EMAIL.test(form.email)) er.email = 'Enter a valid email address';
    if (!form.password) er.password = 'Password is required';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const u = await login(form.email, form.password);
      toast.success(`Welcome back, ${u.name.split(' ')[0]}!`);
    } catch (err) {
      const p = parseError(err); setErrors({ form: p.message, ...p.fields });
    } finally { setBusy(false); }
  };
  const demo = [['Customer', 'customer@demo.com', 'Password@123'], ['Professional', 'provider@demo.com', 'Password@123'], ['Admin', 'admin@domesticgap.com', 'Admin@123']];
  return (
    <AuthShell title="Welcome back" subtitle="Log in to manage your bookings and track your professionals." footer={<>New to Domestic-Gap? <Link to="/register" className="font-semibold text-teal-600">Create an account</Link></>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{errors.form}</div>}
        <Field label="Email" icon={Mail} type="email" autoComplete="email" placeholder="you@example.com" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} error={errors.email} />
        <Field label="Password" icon={Lock} type="password" autoComplete="current-password" placeholder="••••••••" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
        <div className="text-right"><Link to="/forgot-password" className="text-sm font-medium text-teal-600">Forgot password?</Link></div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? <Spinner /> : 'Log in'}</button>
      </form>
      <div className="mt-6 rounded-2xl border border-dashed border-navy-100 p-4">
        <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-navy-400"><Sparkles size={13} />Demo accounts (click to fill)</p>
        <div className="flex flex-wrap gap-2">{demo.map(([l, e, p]) => <button key={l} type="button" onClick={() => setForm({ email: e, password: p })} className="rounded-lg bg-navy-50 px-3 py-1.5 text-xs font-semibold text-navy-700 hover:bg-teal-50 hover:text-teal-700">{l}</button>)}</div>
      </div>
    </AuthShell>
  );
}

/* ------------------------------ Register ------------------------------ */
export function Register() {
  const { register, user } = useAuth();
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const [role, setRole] = useState(sp.get('role') === 'provider' ? 'provider' : 'customer');
  const [services, setServices] = useState([]);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '', category: '', experience: '', hourlyRate: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.get('/services').then((r) => setServices(r.data.services)).catch(() => {}); }, []);
  useEffect(() => { if (user) nav(homeFor(user.role), { replace: true }); }, [user]); // eslint-disable-line
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = 'Enter your full name';
    if (!EMAIL.test(form.email)) er.email = 'Enter a valid email address';
    if (form.phone && !/^[+\d][\d\s-]{6,17}$/.test(form.phone)) er.phone = 'Enter a valid phone number';
    if (form.password.length < 6) er.password = 'Use at least 6 characters';
    if (form.confirm !== form.password) er.confirm = 'Passwords do not match';
    if (role === 'provider') {
      if (!form.category) er.category = 'Select your profession';
      if (form.experience === '' || Number(form.experience) < 0) er.experience = 'Enter years of experience';
    }
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const u = await register({ name: form.name, email: form.email, phone: form.phone, password: form.password, role, category: form.category, experience: form.experience, hourlyRate: form.hourlyRate });
      toast.success('Account created!');
      nav(homeFor(u.role), { replace: true });
    } catch (err) {
      const p = parseError(err); setErrors({ form: p.message, ...p.fields });
    } finally { setBusy(false); }
  };

  return (
    <AuthShell title="Create your account" subtitle="Join Domestic-Gap in under a minute." footer={<>Already have an account? <Link to="/login" className="font-semibold text-teal-600">Log in</Link></>}>
      <div className="mb-5 grid grid-cols-2 gap-2 rounded-2xl bg-navy-50 p-1.5">
        {[['customer', 'I need a service', User], ['provider', "I'm a professional", Briefcase]].map(([r, l, I]) => (
          <button key={r} type="button" onClick={() => setRole(r)} className={cx('flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition', role === r ? 'bg-white text-navy-900 shadow-card' : 'text-navy-400')}><I size={16} />{l}</button>
        ))}
      </div>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{errors.form}</div>}
        <Field label="Full name" icon={User} placeholder="Aarav Mehta" value={form.name} onChange={set('name')} error={errors.name} />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Email" icon={Mail} type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} error={errors.email} />
          <Field label="Phone" icon={Phone} placeholder="98765 43210" value={form.phone} onChange={set('phone')} error={errors.phone} />
        </div>
        {role === 'provider' && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="grid gap-4 sm:grid-cols-2">
            <Field as="select" label="Profession" icon={Wrench} value={form.category} onChange={set('category')} error={errors.category} className="sm:col-span-2">
              <option value="">Select your profession</option>{services.map((s) => <option key={s._id} value={s._id}>{s.name}</option>)}
            </Field>
            <Field label="Experience (years)" type="number" min="0" value={form.experience} onChange={set('experience')} error={errors.experience} />
            <Field label="Rate per visit (₹)" type="number" min="0" value={form.hourlyRate} onChange={set('hourlyRate')} error={errors.hourlyRate} />
          </motion.div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Password" icon={Lock} type="password" placeholder="Min 6 characters" value={form.password} onChange={set('password')} error={errors.password} />
          <Field label="Confirm password" icon={Lock} type="password" placeholder="Repeat password" value={form.confirm} onChange={set('confirm')} error={errors.confirm} />
        </div>
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? <Spinner /> : role === 'provider' ? 'Apply as Professional' : 'Create account'}</button>
        {role === 'provider' && <p className="text-center text-xs text-navy-400">Professional accounts are reviewed by our team before going live.</p>}
      </form>
    </AuthShell>
  );
}

/* ------------------------------ Forgot ------------------------------ */
export function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    if (!EMAIL.test(email)) return setError('Enter a valid email address');
    setError(''); setBusy(true);
    try { const { data } = await api.post('/auth/forgot-password', { email }); setDone(data); }
    catch (err) { setError(parseError(err).message); }
    finally { setBusy(false); }
  };
  return (
    <AuthShell title="Forgot password?" subtitle="Enter your email and we'll send you a reset link." footer={<Link to="/login" className="font-semibold text-teal-600">← Back to login</Link>}>
      {done ? (
        <div className="rounded-2xl bg-teal-50 p-5 text-sm text-teal-800">
          <CheckCircle2 className="mb-2 text-teal-500" />
          <p className="font-semibold">{done.message}</p>
          {done.devResetUrl && (<p className="mt-3 break-all rounded-lg bg-white p-3 text-xs text-navy-600">Development mode (no SMTP configured): <Link className="font-semibold text-blue-600 underline" to={new URL(done.devResetUrl).pathname}>open reset link</Link></p>)}
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4" noValidate>
          <Field label="Email" icon={Mail} type="email" placeholder="you@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
          <button className="btn-primary w-full py-3" disabled={busy}>{busy ? <Spinner /> : 'Send reset link'}</button>
        </form>
      )}
    </AuthShell>
  );
}

/* ------------------------------ Reset ------------------------------ */
export function ResetPassword() {
  const { token } = useParams();
  const nav = useNavigate();
  const [form, setForm] = useState({ password: '', confirm: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.password.length < 6) er.password = 'Use at least 6 characters';
    if (form.confirm !== form.password) er.confirm = 'Passwords do not match';
    setErrors(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    try { await api.post(`/auth/reset-password/${token}`, { password: form.password }); toast.success('Password updated. Please log in.'); nav('/login'); }
    catch (err) { setErrors({ form: parseError(err).message }); }
    finally { setBusy(false); }
  };
  return (
    <AuthShell title="Set a new password" subtitle="Choose a strong password you haven't used before." footer={<Link to="/login" className="font-semibold text-teal-600">← Back to login</Link>}>
      <form onSubmit={submit} className="space-y-4" noValidate>
        {errors.form && <div className="rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{errors.form}</div>}
        <Field label="New password" icon={Lock} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} error={errors.password} />
        <Field label="Confirm password" icon={Lock} type="password" value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} error={errors.confirm} />
        <button className="btn-primary w-full py-3" disabled={busy}>{busy ? <Spinner /> : 'Reset password'}</button>
      </form>
    </AuthShell>
  );
}
