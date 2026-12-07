import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Briefcase, Calendar, TrendingUp, Wallet } from 'lucide-react';
import { useFetch } from '../../lib/hooks';
import { EmptyState, ErrorState, PageHeader, PageLoader, StatCard } from '../../components/ui';
import { fmtDateTime, money } from '../../lib/utils';

export default function Earnings() {
  const { data, loading, error, reload } = useFetch('/providers/me/earnings');
  if (loading) return <PageLoader />;
  if (error) return <ErrorState message={error} onRetry={reload} />;
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageHeader title="Earnings overview" subtitle="Net earnings after the platform commission." />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={Wallet} label="Total earned" value={money(data.total)} />
        <StatCard icon={Calendar} label="Today" value={money(data.today)} tone="from-violet-500 to-blue-600" />
        <StatCard icon={TrendingUp} label="Last 30 days" value={money(data.month)} tone="from-emerald-500 to-teal-500" />
        <StatCard icon={Briefcase} label="Jobs done" value={data.jobs} tone="from-amber-400 to-orange-500" />
      </div>
      <div className="card p-5">
        <h3 className="mb-4 font-semibold">Last 7 days</h3>
        <div className="h-64">
          <ResponsiveContainer>
            <BarChart data={data.daily}>
              <defs><linearGradient id="eg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#14B8A6" /><stop offset="100%" stopColor="#1D4ED8" /></linearGradient></defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#EEF2F9" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} fontSize={12} /><YAxis axisLine={false} tickLine={false} fontSize={12} tickFormatter={(v) => `₹${v}`} />
              <Tooltip formatter={(v) => [money(v), 'Earned']} cursor={{ fill: '#F1F5FB' }} contentStyle={{ borderRadius: 12, border: 'none', boxShadow: '0 10px 30px -8px rgba(11,31,58,.25)' }} />
              <Bar dataKey="amount" fill="url(#eg)" radius={[8, 8, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
      <div className="card p-5">
        <h3 className="mb-3 font-semibold">Recent payouts</h3>
        {data.recent.length ? <div className="divide-y divide-navy-50">{data.recent.map((r) => <div key={r._id} className="flex items-center justify-between py-3 text-sm"><div><p className="font-medium">{r.service}</p><p className="text-xs text-navy-400">{r.customer} · {fmtDateTime(r.at)}</p></div><b className="text-emerald-600">+{money(r.amount)}</b></div>)}</div> : <EmptyState icon={Wallet} title="No earnings yet" text="Complete your first job to see earnings here." />}
      </div>
    </div>
  );
}
