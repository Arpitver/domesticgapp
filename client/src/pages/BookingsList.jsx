import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useFetch } from '../lib/hooks';
import { useSocketEvent } from '../context/SocketContext';
import { BookingRow } from '../components/BookingParts';
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../components/ui';
import { ACTIVE_STATUSES, cx } from '../lib/utils';

const TABS = [['all', 'All'], ['active', 'Active'], ['completed', 'Completed'], ['cancelled', 'Cancelled']];

export default function BookingsList() {
  const { user } = useAuth();
  const [tab, setTab] = useState('all');
  const { data, loading, error, reload } = useFetch('/bookings');
  useSocketEvent('booking:updated', () => reload(true));
  const base = user.role === 'provider' ? '/provider' : '/app';
  const all = data?.bookings || [];
  const list = all.filter((b) => tab === 'all' || (tab === 'active' && ACTIVE_STATUSES.includes(b.status)) || (tab === 'completed' && b.status === 'completed') || (tab === 'cancelled' && ['cancelled', 'rejected'].includes(b.status)));
  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader title={user.role === 'provider' ? 'Booking history' : 'My bookings'} subtitle="Every booking, with status, service details and reviews." />
      <div className="mb-5 flex gap-2 overflow-x-auto pb-1">{TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx('whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold transition', tab === k ? 'bg-navy-900 text-white' : 'bg-white text-navy-500 ring-1 ring-navy-100 hover:ring-teal-300')}>{l}{k === 'all' && ` (${all.length})`}</button>)}</div>
      {error && <ErrorState message={error} onRetry={reload} />}
      <div className="space-y-3">{loading && [0, 1, 2].map((i) => <Skeleton key={i} className="h-20" />)}{list.map((b) => <BookingRow key={b._id} b={b} base={base} viewer={user.role} />)}</div>
      {!loading && !error && !list.length && <EmptyState icon={CalendarX} title="No bookings here" text="Bookings matching this filter will show up here." action={user.role === 'customer' && <Link to="/app/book" className="btn-primary">Book a service</Link>} />}
    </div>
  );
}
