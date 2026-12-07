import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgeCheck, Camera, Crosshair, History, Lock, MapPin, Plus, Search, Star, Trash2, User } from 'lucide-react';
import { api, parseError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../lib/hooks';
import LiveMap from '../components/map/LiveMap';
import { Avatar, EmptyState, Field, PageHeader, Spinner, Stars, Toggle } from '../components/ui';
import { cx, DEFAULT_CENTER, fmtDate, geocode, getPosition, reverseGeocode } from '../lib/utils';

function PersonalInfo() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({ name: user.name, phone: user.phone || '', headline: user.provider?.headline || '', bio: user.provider?.bio || '', experience: user.provider?.experience ?? 0, hourlyRate: user.provider?.hourlyRate ?? 0 });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const file = useRef();
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const upload = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) return toast.error('Image must be under 3 MB');
    const fd = new FormData(); fd.append('avatar', f);
    setUploading(true);
    try { const { data } = await api.post('/users/avatar', fd); setUser((u) => ({ ...u, avatar: data.user.avatar })); toast.success('Profile photo updated'); }
    catch (err) { toast.error(parseError(err).message); } finally { setUploading(false); e.target.value = ''; }
  };
  const save = async (e) => {
    e.preventDefault();
    const er = {};
    if (form.name.trim().length < 2) er.name = 'Enter your name';
    if (form.phone && !/^[+\d][\d\s-]{6,17}$/.test(form.phone)) er.phone = 'Enter a valid phone number';
    if (user.role === 'provider' && Number(form.experience) < 0) er.experience = 'Must be 0 or more';
    setErrors(er); if (Object.keys(er).length) return;
    setBusy(true);
    try {
      const body = { name: form.name, phone: form.phone };
      if (user.role === 'provider') body.provider = { headline: form.headline, bio: form.bio, experience: form.experience, hourlyRate: form.hourlyRate };
      const { data } = await api.put('/users/profile', body);
      setUser((u) => ({ ...u, ...data.user, provider: { ...u.provider, ...data.user.provider } })); toast.success('Profile saved');
    } catch (err) { const p = parseError(err); setErrors(p.fields); toast.error(p.message); } finally { setBusy(false); }
  };
  return (
    <form onSubmit={save} className="card space-y-5 p-5 sm:p-6" noValidate>
      <div className="flex items-center gap-5">
        <div className="relative"><Avatar user={user} size={88} /><button type="button" onClick={() => file.current.click()} className="absolute -bottom-1 -right-1 grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-blue-600 to-teal-500 text-white shadow-glow" aria-label="Upload photo">{uploading ? <Spinner /> : <Camera size={16} />}</button><input ref={file} type="file" accept="image/*" hidden onChange={upload} /></div>
        <div><h3 className="flex items-center gap-1.5 text-lg font-semibold">{user.name}{user.provider?.isVerified && <BadgeCheck size={18} className="text-teal-500" />}</h3><p className="text-sm text-navy-400">{user.email}</p><p className="mt-0.5 text-xs capitalize text-teal-600">{user.role}</p></div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full name" value={form.name} onChange={set('name')} error={errors.name} />
        <Field label="Phone" value={form.phone} onChange={set('phone')} error={errors.phone} />
        <Field label="Email" value={user.email} disabled className="sm:col-span-2" />
        {user.role === 'provider' && (<>
          <Field label="Headline" value={form.headline} onChange={set('headline')} className="sm:col-span-2" maxLength={90} />
          <Field as="textarea" label="About you" value={form.bio} onChange={set('bio')} className="sm:col-span-2" maxLength={500} />
          <Field label="Experience (years)" type="number" min="0" value={form.experience} onChange={set('experience')} error={errors.experience} />
          <Field label="Rate per visit (₹)" type="number" min="0" value={form.hourlyRate} onChange={set('hourlyRate')} />
        </>)}
      </div>
      <button className="btn-primary" disabled={busy}>{busy ? <Spinner /> : 'Save changes'}</button>
    </form>
  );
}

function Addresses() {
  const { user, setUser } = useAuth();
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ label: 'Home', line: '', lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng });
  const [q, setQ] = useState('');
  const [results, setResults] = useState([]);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const pick = async (p) => { setForm((f) => ({ ...f, ...p, line: 'Locating…' })); const line = await reverseGeocode(p.lat, p.lng); setForm((f) => ({ ...f, ...p, line })); };
  const search = async () => { try { setResults(await geocode(q)); } catch { toast.error('Address search unavailable – pin it on the map.'); } };
  const save = async () => {
    if (form.line.trim().length < 4) return setErr('Enter or pin an address');
    setBusy(true);
    try { const { data } = await api.post('/users/addresses', form); setUser((u) => ({ ...u, addresses: data.user.addresses })); setAdding(false); setForm({ label: 'Home', line: '', lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng }); setErr(''); toast.success('Address saved'); }
    catch (e) { setErr(parseError(e).message); } finally { setBusy(false); }
  };
  const del = async (id) => { const { data } = await api.delete(`/users/addresses/${id}`); setUser((u) => ({ ...u, addresses: data.user.addresses })); toast.success('Address removed'); };
  return (
    <div className="space-y-4">
      {user.addresses?.map((a) => (
        <div key={a._id} className="card flex items-center gap-4 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-teal-50 text-teal-600"><MapPin size={20} /></span><div className="min-w-0 flex-1"><p className="font-semibold">{a.label}</p><p className="truncate text-sm text-navy-400">{a.line}</p></div><button onClick={() => del(a._id)} className="rounded-lg p-2 text-navy-300 hover:bg-rose-50 hover:text-rose-500" aria-label="Delete"><Trash2 size={17} /></button></div>
      ))}
      {!user.addresses?.length && !adding && <EmptyState icon={MapPin} title="No saved addresses" text="Save your home or office to book faster." />}
      {adding ? (
        <div className="card space-y-4 p-5">
          <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
            <Field as="select" label="Label" value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })}>{['Home', 'Office', 'Other'].map((x) => <option key={x}>{x}</option>)}</Field>
            <div><label className="label">Search</label><div className="flex gap-2"><input className="input" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), search())} placeholder="Search address" /><button type="button" className="btn-navy" onClick={search}><Search size={16} /></button><button type="button" className="btn-outline" title="Use my location" onClick={async () => { try { pick(await getPosition()); } catch { toast.error('Location unavailable'); } }}><Crosshair size={16} /></button></div></div>
          </div>
          {!!results.length && <div className="card divide-y divide-navy-50">{results.map((r) => <button key={r.label} type="button" onClick={() => { setForm({ ...form, line: r.label, lat: r.lat, lng: r.lng }); setResults([]); }} className="block w-full px-4 py-2.5 text-left text-sm hover:bg-navy-50">{r.label}</button>)}</div>}
          <Field as="textarea" label="Address" value={form.line} onChange={(e) => setForm({ ...form, line: e.target.value })} error={err} />
          <LiveMap className="h-56" picked={{ lat: form.lat, lng: form.lng }} onPick={pick} fit={false} route={false} />
          <div className="flex gap-2"><button className="btn-primary" onClick={save} disabled={busy}>{busy ? <Spinner /> : 'Save address'}</button><button className="btn-ghost" onClick={() => setAdding(false)}>Cancel</button></div>
        </div>
      ) : <button className="btn-outline" onClick={() => setAdding(true)}><Plus size={16} />Add address</button>}
    </div>
  );
}

function Reviews() {
  const { user } = useAuth();
  const mine = useFetch(user.role === 'provider' ? `/providers/${user._id}/reviews` : '/bookings', user.role === 'customer' ? { status: 'completed' } : undefined);
  const items = user.role === 'provider' ? mine.data?.reviews || [] : (mine.data?.bookings || []).filter((b) => b.review?.rating);
  return (
    <div className="space-y-3">
      {items.map((r) => (
        <div key={r._id} className="card p-4">
          <div className="flex items-center justify-between"><p className="font-semibold">{user.role === 'provider' ? r.customer?.name : r.provider?.name} <span className="font-normal text-navy-400">· {r.service?.name}</span></p><Stars value={user.role === 'provider' ? r.rating : r.review.rating} /></div>
          <p className="mt-1 text-sm text-navy-500">{(user.role === 'provider' ? r.comment : r.review.comment) || 'No comment.'}</p>
          <p className="mt-1 text-xs text-navy-300">{fmtDate(user.role === 'provider' ? r.createdAt : r.review.createdAt)}</p>
        </div>
      ))}
      {!mine.loading && !items.length && <EmptyState icon={Star} title="No reviews yet" text={user.role === 'provider' ? 'Reviews from customers will appear here.' : 'Rate a completed booking to see it here.'} />}
    </div>
  );
}

function SettingsTab() {
  const { user, setUser } = useAuth();
  const [pw, setPw] = useState({ currentPassword: '', newPassword: '' });
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const toggle = async (k, v) => {
    setUser((u) => ({ ...u, settings: { ...u.settings, [k]: v } }));
    try { await api.put('/users/settings', { [k]: v }); } catch { toast.error('Could not save setting'); }
  };
  const change = async (e) => {
    e.preventDefault();
    const er = {};
    if (!pw.currentPassword) er.currentPassword = 'Enter your current password';
    if (pw.newPassword.length < 6) er.newPassword = 'Use at least 6 characters';
    setErrors(er); if (Object.keys(er).length) return;
    setBusy(true);
    try { await api.post('/auth/change-password', pw); toast.success('Password changed'); setPw({ currentPassword: '', newPassword: '' }); }
    catch (err) { setErrors(parseError(err).fields); toast.error(parseError(err).message); } finally { setBusy(false); }
  };
  const rows = [['emailNotifications', 'Email notifications', 'Booking updates and receipts by email'], ['pushNotifications', 'In-app & push alerts', 'Real-time alerts for status changes'], ['smsNotifications', 'SMS alerts', 'Text messages for arrivals and reminders']];
  return (
    <div className="space-y-6">
      <div className="card divide-y divide-navy-50">{rows.map(([k, t, d]) => <div key={k} className="flex items-center justify-between gap-4 p-4"><div><p className="font-medium">{t}</p><p className="text-xs text-navy-400">{d}</p></div><Toggle checked={!!user.settings?.[k]} onChange={(v) => toggle(k, v)} /></div>)}</div>
      <form onSubmit={change} className="card space-y-4 p-5" noValidate>
        <h3 className="flex items-center gap-2 font-semibold"><Lock size={17} />Change password</h3>
        <Field label="Current password" type="password" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} error={errors.currentPassword} />
        <Field label="New password" type="password" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} error={errors.newPassword} />
        <button className="btn-navy" disabled={busy}>{busy ? <Spinner /> : 'Update password'}</button>
      </form>
    </div>
  );
}

export default function Profile() {
  const { user } = useAuth();
  const tabs = [['info', 'Personal info', User], ...(user.role === 'customer' ? [['addresses', 'Saved addresses', MapPin]] : []), ['reviews', 'Ratings & reviews', Star], ['settings', 'Account settings', Lock]];
  const [tab, setTab] = useState('info');
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Profile & settings" subtitle="Manage your personal information and preferences." action={<Link to={user.role === 'provider' ? '/provider/bookings' : '/app/bookings'} className="btn-outline"><History size={16} />Booking history</Link>} />
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">{tabs.map(([k, l, I]) => <button key={k} onClick={() => setTab(k)} className={cx('flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition', tab === k ? 'bg-navy-900 text-white' : 'bg-white text-navy-500 ring-1 ring-navy-100 hover:ring-teal-300')}><I size={15} />{l}</button>)}</div>
      {tab === 'info' && <PersonalInfo />}{tab === 'addresses' && <Addresses />}{tab === 'reviews' && <Reviews />}{tab === 'settings' && <SettingsTab />}
    </div>
  );
}
