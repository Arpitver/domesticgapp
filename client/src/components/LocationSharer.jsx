import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { Navigation, Radio, Square, Zap } from 'lucide-react';
import { useSocket } from '../context/SocketContext';
import { api } from '../lib/api';
import { cx, distKm } from '../lib/utils';

/**
 * Provider-side live location sharing.
 *  - "Share GPS": streams navigator.geolocation to the server via Socket.IO
 *  - "Simulate drive": moves the worker toward the customer – perfect for demos on a desktop
 */
export default function LocationSharer({ bookingId, start, target, onPosition, compact }) {
  const { socket } = useSocket();
  const [mode, setMode] = useState('off');
  const timer = useRef(null);
  const watch = useRef(null);
  const cur = useRef(start);
  useEffect(() => { if (start && !cur.current) cur.current = start; }, [start?.lat, start?.lng]); // eslint-disable-line

  const emit = (p) => {
    cur.current = p;
    socket?.emit('location:update', { bookingId, lat: p.lat, lng: p.lng });
    onPosition?.(p);
  };
  const stop = () => {
    clearInterval(timer.current); timer.current = null;
    if (watch.current != null) navigator.geolocation.clearWatch(watch.current);
    watch.current = null; setMode('off');
  };
  useEffect(() => stop, []); // eslint-disable-line

  const startGps = () => {
    if (!navigator.geolocation) return toast.error('GPS is not available on this device');
    stop();
    watch.current = navigator.geolocation.watchPosition(
      (p) => emit({ lat: p.coords.latitude, lng: p.coords.longitude }),
      () => { toast.error('Could not read GPS. Use the simulator instead.'); stop(); },
      { enableHighAccuracy: true, maximumAge: 2000 }
    );
    setMode('gps'); toast.success('Sharing your live location');
  };

  const startSim = () => {
    if (!target) return toast.error('Customer location is unknown for this booking');
    stop();
    if (!cur.current) cur.current = { lat: target.lat + 0.02, lng: target.lng + 0.02 };
    setMode('sim');
    timer.current = setInterval(() => {
      const c = cur.current;
      if (distKm(c, target) < 0.04) { emit(target); stop(); toast.success('Simulation finished – you have reached the customer'); return; }
      emit({ lat: c.lat + (target.lat - c.lat) * 0.1, lng: c.lng + (target.lng - c.lng) * 0.1 });
    }, 1500);
    toast.success('Simulating drive to customer');
  };

  const Btn = ({ on, onClick, icon: I, children, tone }) => (
    <button onClick={onClick} className={cx('btn flex-1 text-xs sm:text-sm', on ? 'bg-rose-50 text-rose-600 hover:bg-rose-100' : tone)}>{on ? <Square size={14} /> : <I size={15} />}{on ? 'Stop sharing' : children}</button>
  );
  return (
    <div className={cx('rounded-2xl border border-navy-50 bg-white', compact ? 'p-3' : 'p-4')}>
      <div className="mb-3 flex items-center gap-2 text-sm font-semibold"><Radio size={16} className={mode !== 'off' ? 'animate-pulse text-rose-500' : 'text-navy-300'} />Live location sharing {mode !== 'off' && <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold uppercase text-rose-600">Live</span>}</div>
      <div className="flex gap-2">
        {mode !== 'sim' && <Btn on={mode === 'gps'} onClick={mode === 'gps' ? stop : startGps} icon={Navigation} tone="bg-navy-900 text-white hover:bg-navy-700">Share GPS</Btn>}
        {mode !== 'gps' && <Btn on={mode === 'sim'} onClick={mode === 'sim' ? stop : startSim} icon={Zap} tone="bg-teal-50 text-teal-700 hover:bg-teal-100">Simulate drive</Btn>}
      </div>
      <p className="mt-2 text-[11px] text-navy-400">The customer sees your marker and ETA update in real time.</p>
    </div>
  );
}
