import { useNavigate } from 'react-router-dom';
import { BellOff, CheckCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { EmptyState, PageHeader } from '../components/ui';
import { cx, timeAgo } from '../lib/utils';

export default function Notifications() {
  const { notifications, markAllRead, markRead } = useSocket();
  const { user } = useAuth();
  const nav = useNavigate();
  const base = user.role === 'admin' ? '/admin' : user.role === 'provider' ? '/provider' : '/app';
  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Notifications" subtitle="Live updates about your bookings and account." action={<button className="btn-outline" onClick={markAllRead}><CheckCheck size={16} />Mark all read</button>} />
      <div className="card divide-y divide-navy-50 overflow-hidden">
        {notifications.map((n) => (
          <button key={n._id} onClick={() => { markRead(n._id); if (n.booking && user.role !== 'admin') nav(`${base}/bookings/${n.booking}`); }} className={cx('flex w-full gap-4 p-4 text-left transition hover:bg-navy-50', !n.read && 'bg-teal-50/40')}>
            <span className={cx('mt-2 h-2.5 w-2.5 shrink-0 rounded-full', n.read ? 'bg-navy-100' : 'bg-teal-500')} />
            <span className="flex-1"><span className="block font-medium">{n.title}</span><span className="text-sm text-navy-400">{n.message}</span></span>
            <span className="shrink-0 text-xs text-navy-300">{timeAgo(n.createdAt)}</span>
          </button>
        ))}
      </div>
      {!notifications.length && <EmptyState icon={BellOff} title="No notifications" text="We'll let you know when something happens." />}
    </div>
  );
}
