import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { BadgeCheck, Ban, CheckCircle2, Pencil, Plus, Search, ShieldCheck, Trash2, XCircle } from 'lucide-react';
import { api, parseError } from '../../lib/api';
import { useFetch } from '../../lib/hooks';
import { useSocketEvent } from '../../context/SocketContext';
import { Avatar, EmptyState, ErrorState, Field, Modal, PageHeader, PageLoader, ServiceIcon, SERVICE_COLORS, Spinner, StatusBadge, Toggle } from '../../components/ui';
import { cx, fmtDate, fmtDateTime, money } from '../../lib/utils';

const Table = ({ head, children }) => (
  <div className="card overflow-x-auto scrollbar-thin"><table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-navy-50 bg-navy-50/60 text-xs uppercase tracking-wide text-navy-400"><tr>{head.map((h) => <th key={h} className="px-4 py-3 font-semibold">{h}</th>)}</tr></thead><tbody className="divide-y divide-navy-50">{children}</tbody></table></div>
);

/* ------------------------- Provider verification ------------------------- */
export function AdminProviders() {
  const { data, loading, error, reload, setData } = useFetch('/admin/users', { role: 'provider' });
  const [filter, setFilter] = useState('pending');
  const [busy, setBusy] = useState('');
  const verify = async (id, status) => {
    setBusy(id + status);
    try { const r = await api.patch(`/admin/providers/${id}/verify`, { status }); setData((d) => ({ users: d.users.map((u) => (u._id === id ? r.data.user : u)) })); toast.success(`Provider ${status}`); }
    catch (e) { toast.error(parseError(e).message); } finally { setBusy(''); }
  };
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const users = data.users.filter((u) => filter === 'all' || u.provider?.verificationStatus === filter);
  return (
    <div>
      <PageHeader title="Provider verification" subtitle="Review new professionals before they can accept bookings." />
      <div className="mb-5 flex gap-2">{['pending', 'approved', 'rejected', 'all'].map((f) => <button key={f} onClick={() => setFilter(f)} className={cx('rounded-full px-4 py-2 text-sm font-semibold capitalize', filter === f ? 'bg-navy-900 text-white' : 'bg-white text-navy-500 ring-1 ring-navy-100')}>{f}</button>)}</div>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {users.map((u) => (
          <div key={u._id} className="card p-5">
            <div className="flex items-center gap-3"><Avatar user={u} size={52} /><div className="min-w-0"><p className="truncate font-semibold">{u.name}</p><p className="truncate text-xs text-navy-400">{u.email}</p></div></div>
            <dl className="mt-4 grid grid-cols-3 gap-2 text-center text-xs"><div className="rounded-xl bg-navy-50 py-2"><dt className="text-navy-400">Category</dt><dd className="font-semibold">{u.provider?.category?.name || '—'}</dd></div><div className="rounded-xl bg-navy-50 py-2"><dt className="text-navy-400">Experience</dt><dd className="font-semibold">{u.provider?.experience} yrs</dd></div><div className="rounded-xl bg-navy-50 py-2"><dt className="text-navy-400">Rate</dt><dd className="font-semibold">{money(u.provider?.hourlyRate)}</dd></div></dl>
            <div className="mt-4 flex items-center justify-between">
              <span className={cx('rounded-full px-2.5 py-1 text-xs font-semibold capitalize', { pending: 'bg-amber-50 text-amber-700', approved: 'bg-emerald-50 text-emerald-700', rejected: 'bg-rose-50 text-rose-700' }[u.provider?.verificationStatus])}>{u.provider?.verificationStatus}</span>
              <div className="flex gap-2">
                {u.provider?.verificationStatus !== 'rejected' && <button className="btn-danger px-3 py-2" disabled={!!busy} onClick={() => verify(u._id, 'rejected')}>{busy === u._id + 'rejected' ? <Spinner /> : <XCircle size={15} />}Reject</button>}
                {u.provider?.verificationStatus !== 'approved' && <button className="btn-primary px-3 py-2" disabled={!!busy} onClick={() => verify(u._id, 'approved')}>{busy === u._id + 'approved' ? <Spinner /> : <BadgeCheck size={15} />}Approve</button>}
              </div>
            </div>
          </div>
        ))}
      </div>
      {!users.length && <EmptyState icon={ShieldCheck} title="Nothing to review" text={`No ${filter === 'all' ? '' : filter} providers.`} />}
    </div>
  );
}

/* ------------------------- User management ------------------------- */
export function AdminUsers() {
  const [role, setRole] = useState('');
  const [q, setQ] = useState('');
  const { data, loading, error, reload, setData } = useFetch('/admin/users', { role, q });
  const block = async (u) => {
    try { const r = await api.patch(`/admin/users/${u._id}/block`, { blocked: !u.isBlocked }); setData((d) => ({ users: d.users.map((x) => (x._id === u._id ? r.data.user : x)) })); toast.success(r.data.user.isBlocked ? 'User suspended' : 'User reinstated'); }
    catch (e) { toast.error(parseError(e).message); }
  };
  const del = async (u) => {
    if (!confirm(`Permanently delete ${u.name}?`)) return;
    try { await api.delete(`/admin/users/${u._id}`); setData((d) => ({ users: d.users.filter((x) => x._id !== u._id) })); toast.success('User deleted'); } catch (e) { toast.error(parseError(e).message); }
  };
  return (
    <div>
      <PageHeader title="User management" subtitle="Search, suspend or remove accounts." />
      <div className="mb-5 flex flex-wrap gap-3">
        <div className="relative min-w-[14rem] flex-1 sm:max-w-sm"><Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-navy-300" /><input className="input pl-10" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input w-auto" value={role} onChange={(e) => setRole(e.target.value)}><option value="">All roles</option><option value="customer">Customers</option><option value="provider">Providers</option><option value="admin">Admins</option></select>
      </div>
      {error && <ErrorState message={error} onRetry={reload} />}
      {loading ? <PageLoader /> : (
        <Table head={['User', 'Role', 'Joined', 'Status', 'Actions']}>
          {data.users.map((u) => (
            <tr key={u._id} className="hover:bg-navy-50/40">
              <td className="px-4 py-3"><div className="flex items-center gap-3"><Avatar user={u} size={36} /><div><p className="font-medium">{u.name}</p><p className="text-xs text-navy-400">{u.email}</p></div></div></td>
              <td className="px-4 py-3 capitalize">{u.role}</td><td className="px-4 py-3 text-navy-500">{fmtDate(u.createdAt)}</td>
              <td className="px-4 py-3"><span className={cx('rounded-full px-2.5 py-1 text-xs font-semibold', u.isBlocked ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-700')}>{u.isBlocked ? 'Suspended' : 'Active'}</span></td>
              <td className="px-4 py-3">{u.role !== 'admin' && <div className="flex gap-1"><button onClick={() => block(u)} className="rounded-lg p-2 text-navy-400 hover:bg-amber-50 hover:text-amber-600" title={u.isBlocked ? 'Reinstate' : 'Suspend'}>{u.isBlocked ? <CheckCircle2 size={17} /> : <Ban size={17} />}</button><button onClick={() => del(u)} className="rounded-lg p-2 text-navy-400 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 size={17} /></button></div>}</td>
            </tr>
          ))}
        </Table>
      )}
      {!loading && !data?.users.length && <EmptyState icon={Search} title="No users found" />}
    </div>
  );
}

/* ------------------------- Booking management ------------------------- */
export function AdminBookings() {
  const [status, setStatus] = useState('');
  const { data, loading, error, reload, setData } = useFetch('/admin/bookings', { status });
  useSocketEvent('admin:refresh', () => reload(true));
  const setS = async (b, s) => {
    try { await api.patch(`/bookings/${b._id}/status`, { status: s }); toast.success('Booking updated'); reload(true); } catch (e) { toast.error(parseError(e).message); }
  };
  return (
    <div>
      <PageHeader title="Booking management" subtitle="Monitor and intervene on any booking." />
      <select className="input mb-5 w-auto" value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{['confirmed', 'assigned', 'on_the_way', 'arrived', 'in_progress', 'completed', 'rejected', 'cancelled'].map((s) => <option key={s} value={s}>{s.replace(/_/g, ' ')}</option>)}</select>
      {error && <ErrorState message={error} onRetry={reload} />}
      {loading ? <PageLoader /> : (
        <Table head={['Booking', 'Customer', 'Professional', 'When', 'Amount', 'Status', '']}>
          {data.bookings.map((b) => (
            <tr key={b._id} className="hover:bg-navy-50/40">
              <td className="px-4 py-3 font-medium">{b.service?.name}<p className="text-xs font-normal text-navy-300">#{b._id.slice(-6).toUpperCase()}</p></td>
              <td className="px-4 py-3">{b.customer?.name}</td><td className="px-4 py-3">{b.provider?.name}</td><td className="px-4 py-3 text-navy-500">{fmtDateTime(b.scheduledAt)}</td>
              <td className="px-4 py-3 font-medium">{money(b.price)}</td><td className="px-4 py-3"><StatusBadge status={b.status} /></td>
              <td className="px-4 py-3"><div className="flex items-center gap-2"><Link to={`/admin/bookings/${b._id}`} className="text-xs font-semibold text-teal-600">View</Link>{!['completed', 'cancelled', 'rejected'].includes(b.status) && <button onClick={() => confirm('Cancel this booking?') && setS(b, 'cancelled')} className="text-xs font-semibold text-rose-500">Cancel</button>}</div></td>
            </tr>
          ))}
        </Table>
      )}
      {!loading && !data?.bookings.length && <EmptyState icon={Search} title="No bookings found" />}
    </div>
  );
}

/* ------------------------- Service categories ------------------------- */
const ICONS = ['Zap', 'Droplets', 'Sparkles', 'Snowflake', 'Hammer', 'PaintRoller', 'WashingMachine', 'Bug', 'Wrench', 'Wifi', 'Truck', 'Scissors', 'Lightbulb', 'Sofa', 'Car', 'Flower2'];
const COLOR_KEYS = Object.keys(SERVICE_COLORS);

export function AdminServices() {
  const { data, loading, error, reload } = useFetch('/services', { all: 1 });
  const [edit, setEdit] = useState(null);
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const open = (s) => { setErrors({}); setEdit(s || { name: '', description: '', icon: 'Wrench', color: 'teal', basePrice: 499, isActive: true }); };
  const save = async () => {
    const er = {};
    if (edit.name.trim().length < 2) er.name = 'Enter a name';
    if (!(Number(edit.basePrice) >= 0)) er.basePrice = 'Enter a valid price';
    setErrors(er); if (Object.keys(er).length) return;
    setBusy(true);
    try { edit._id ? await api.put(`/services/${edit._id}`, edit) : await api.post('/services', edit); toast.success('Category saved'); setEdit(null); reload(true); }
    catch (e) { const p = parseError(e); setErrors(p.fields); toast.error(p.message); } finally { setBusy(false); }
  };
  const del = async (s) => { if (!confirm(`Delete ${s.name}?`)) return; try { await api.delete(`/services/${s._id}`); toast.success('Deleted'); reload(true); } catch (e) { toast.error(parseError(e).message); } };
  const toggle = async (s) => { try { await api.put(`/services/${s._id}`, { isActive: !s.isActive }); reload(true); } catch (e) { toast.error(parseError(e).message); } };
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <div>
      <PageHeader title="Service categories" subtitle="Control what customers can book." action={<button className="btn-primary" onClick={() => open()}><Plus size={16} />Add category</button>} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.services.map((s) => (
          <div key={s._id} className={cx('card p-5', !s.isActive && 'opacity-60')}>
            <div className="flex items-start justify-between"><span className={`grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br text-white ${SERVICE_COLORS[s.color] || SERVICE_COLORS.teal}`}><ServiceIcon name={s.icon} /></span><Toggle checked={s.isActive} onChange={() => toggle(s)} /></div>
            <h3 className="mt-4 font-semibold">{s.name}</h3><p className="mt-1 line-clamp-2 text-sm text-navy-400">{s.description}</p>
            <div className="mt-4 flex items-center justify-between text-sm"><span className="text-navy-500">{money(s.basePrice)} · {s.providerCount} pros</span><div className="flex gap-1"><button onClick={() => open(s)} className="rounded-lg p-2 text-navy-400 hover:bg-navy-50"><Pencil size={16} /></button><button onClick={() => del(s)} className="rounded-lg p-2 text-navy-400 hover:bg-rose-50 hover:text-rose-500"><Trash2 size={16} /></button></div></div>
          </div>
        ))}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={edit?._id ? 'Edit category' : 'New category'}>
        {edit && (<div className="space-y-4">
          <Field label="Name" value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} error={errors.name} />
          <Field as="textarea" label="Description" value={edit.description || ''} onChange={(e) => setEdit({ ...edit, description: e.target.value })} />
          <div className="grid grid-cols-2 gap-4"><Field label="Base price (₹)" type="number" min="0" value={edit.basePrice} onChange={(e) => setEdit({ ...edit, basePrice: e.target.value })} error={errors.basePrice} /><Field as="select" label="Colour" value={edit.color} onChange={(e) => setEdit({ ...edit, color: e.target.value })}>{COLOR_KEYS.map((c) => <option key={c}>{c}</option>)}</Field></div>
          <div><label className="label">Icon</label><div className="flex flex-wrap gap-2">{ICONS.map((i) => <button key={i} type="button" onClick={() => setEdit({ ...edit, icon: i })} className={cx('grid h-10 w-10 place-items-center rounded-xl border transition', edit.icon === i ? 'border-teal-400 bg-teal-50 text-teal-600' : 'border-navy-100 text-navy-400 hover:border-teal-300')}><ServiceIcon name={i} size={18} /></button>)}</div></div>
          <button className="btn-primary w-full" onClick={save} disabled={busy}>{busy ? <Spinner /> : 'Save category'}</button>
        </div>)}
      </Modal>
    </div>
  );
}
