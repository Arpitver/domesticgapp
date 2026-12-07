import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, Search, Users } from 'lucide-react';
import { motion } from 'framer-motion';
import { useFetch } from '../lib/hooks';
import { EmptyState, ErrorState, ServiceIcon, SERVICE_COLORS, Skeleton } from '../components/ui';

export default function ExploreServices() {
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  const { data, loading, error, reload } = useFetch('/services');
  const list = (data?.services || []).filter((s) => `${s.name} ${s.description}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="bg-gradient-to-b from-navy-50/70 to-white">
      <div className="section py-14">
        <h1 className="text-4xl font-extrabold">Explore <span className="gradient-text">Services</span></h1>
        <p className="mt-2 text-navy-400">{sp.get('loc') ? `Showing services near ${sp.get('loc')}.` : 'Choose a category to find verified professionals near you.'}</p>
        <div className="relative mt-6 max-w-md"><Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-navy-300" /><input className="input pl-11" placeholder="Search services…" value={q} onChange={(e) => setQ(e.target.value)} /></div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {loading && Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-56" />)}
          {list.map((s, i) => (
            <motion.div key={s._id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.04 }}>
              <Link to={`/app/book?service=${s._id}`} state={{ from: `/app/book?service=${s._id}` }} className="card group block p-5 transition hover:-translate-y-1.5 hover:shadow-lift">
                <span className={`grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br text-white shadow-lg ${SERVICE_COLORS[s.color] || SERVICE_COLORS.teal}`}><ServiceIcon name={s.icon} size={26} /></span>
                <h3 className="mt-5 text-lg font-semibold">{s.name}</h3>
                <p className="mt-1 text-sm text-navy-400">{s.description}</p>
                <div className="mt-4 flex items-center justify-between text-sm"><span className="flex items-center gap-1 text-navy-500"><Users size={14} />{s.providerCount} pros</span><span className="font-semibold">from ₹{s.basePrice}</span></div>
                <span className="mt-4 flex items-center gap-1 text-sm font-medium text-teal-600 group-hover:gap-2">Book now <ArrowRight size={14} /></span>
              </Link>
            </motion.div>
          ))}
        </div>
        {error && <ErrorState message={error} onRetry={reload} />}
        {!loading && !error && !list.length && <EmptyState icon={Search} title="No services match your search" text="Try a different keyword." />}
      </div>
    </div>
  );
}
