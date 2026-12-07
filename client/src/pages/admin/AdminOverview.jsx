import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Activity, CalendarCheck, IndianRupee, Percent, ShieldAlert, UserCheck, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useFetch } from '../../lib/hooks';
import { useSocketEvent } from '../../context/SocketContext';
import { ErrorState, PageHeader, PageLoader, StatCard } from '../../components/ui';
import { money } from '../../lib/utils';

const COLORS = ['#1D4ED8', '#14B8A6', '#F59E0B', '#8B5CF6', '#F43F5E', '#0EA5E9', '#10B981', '#64748B'];
const tip = { borderRadius: 12, border: 'none', boxShadow: '0 10px 30px -8px rgba(11,31,58,.25)' };

export default function AdminOverview() {
  const { data, loading, error, reload } = useFetch('/admin/stats');
  useSocketEvent('admin:refresh', () => reload(true));
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  const t = data.totals;
  return (
    <div className="space-y-6">
      <PageHeader title="Admin overview" subtitle="Platform health at a glance — updates live." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Users} label="Total customers" value={t.customers} />
        <StatCard icon={UserCheck} label="Service providers" value={t.providers} tone="from-teal-500 to-emerald-500" hint={`${t.pendingProviders} awaiting verification`} />
        <StatCard icon={CalendarCheck} label="Total bookings" value={t.bookings} tone="from-violet-500 to-blue-600" />
        <StatCard icon={Activity} label="Active bookings" value={t.active} tone="from-amber-400 to-orange-500" />
        <StatCard icon={IndianRupee} label="Gross revenue" value={money(t.revenue)} tone="from-emerald-500 to-teal-500" />
        <StatCard icon={Percent} label="Platform commission" value={money(t.commission)} tone="from-blue-600 to-indigo-600" />
        {t.pendingProviders > 0 && <Link to="/admin/providers" className="sm:col-span-2"><StatCard icon={ShieldAlert} label="Needs attention" value={`${t.pendingProviders} provider${t.pendingProviders > 1 ? 's' : ''} to verify`} tone="from-rose-500 to-orange-500" /></Link>}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.6fr_1fr]">
        <div className="card p-5">
          <h3 className="mb-4 font-semibold">Bookings & revenue · last 14 days</h3>
          <div className="h-72">
            <ResponsiveContainer>
              <AreaChart data={data.daily}>
                <defs>
                  <linearGradient id="gb" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#14B8A6" stopOpacity={0.5} /><stop offset="100%" stopColor="#14B8A6" stopOpacity={0} /></linearGradient>
                  <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1D4ED8" stopOpacity={0.35} /><stop offset="100%" stopColor="#1D4ED8" stopOpacity={0} /></linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} fontSize={11} interval={1} />
                <YAxis yAxisId="l" axisLine={false} tickLine={false} fontSize={11} allowDecimals={false} />
                <YAxis yAxisId="r" orientation="right" axisLine={false} tickLine={false} fontSize={11} tickFormatter={(v) => `₹${v}`} />
                <Tooltip contentStyle={tip} formatter={(v, n) => (n === 'revenue' ? [money(v), 'Revenue'] : [v, 'Bookings'])} />
                <Area yAxisId="r" type="monotone" dataKey="revenue" stroke="#1D4ED8" strokeWidth={2} fill="url(#gr)" />
                <Area yAxisId="l" type="monotone" dataKey="bookings" stroke="#14B8A6" strokeWidth={2.5} fill="url(#gb)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <h3 className="mb-2 font-semibold">Bookings by service</h3>
          <div className="h-60">
            <ResponsiveContainer>
              <PieChart><Pie data={data.byService} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={3}>{data.byService.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip contentStyle={tip} /></PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1.5 text-xs">{data.byService.map((s, i) => <span key={s.name} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />{s.name} ({s.value})</span>)}</div>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="mb-4 font-semibold">Bookings by status</h3>
        <div className="h-56">
          <ResponsiveContainer>
            <BarChart data={data.byStatus} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#EEF2F9" />
              <XAxis type="number" axisLine={false} tickLine={false} fontSize={11} allowDecimals={false} /><YAxis type="category" dataKey="name" axisLine={false} tickLine={false} fontSize={12} width={90} />
              <Tooltip contentStyle={tip} cursor={{ fill: '#F1F5FB' }} /><Bar dataKey="value" radius={[0, 8, 8, 0]} fill="#1D4ED8" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
