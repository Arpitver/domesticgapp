import clsx from 'clsx';
export { clsx as cx };

export const DEFAULT_CENTER = {
  lat: Number(import.meta.env.VITE_DEFAULT_LAT) || 12.9716,
  lng: Number(import.meta.env.VITE_DEFAULT_LNG) || 77.5946,
};

export const money = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
export const fmtDate = (d) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const fmtTime = (d) => new Date(d).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
export const fmtDateTime = (d) => `${fmtDate(d)}, ${fmtTime(d)}`;
export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export const STATUS_FLOW = ['confirmed', 'assigned', 'on_the_way', 'arrived', 'in_progress', 'completed'];
export const STATUS_META = {
  confirmed: { label: 'Booking Confirmed', short: 'Confirmed', tone: 'bg-blue-50 text-blue-700 ring-blue-200', dot: 'bg-blue-500' },
  assigned: { label: 'Professional Assigned', short: 'Assigned', tone: 'bg-indigo-50 text-indigo-700 ring-indigo-200', dot: 'bg-indigo-500' },
  on_the_way: { label: 'On The Way', short: 'On the way', tone: 'bg-amber-50 text-amber-700 ring-amber-200', dot: 'bg-amber-500' },
  arrived: { label: 'Arrived', short: 'Arrived', tone: 'bg-teal-50 text-teal-700 ring-teal-200', dot: 'bg-teal-500' },
  in_progress: { label: 'Service In Progress', short: 'In progress', tone: 'bg-violet-50 text-violet-700 ring-violet-200', dot: 'bg-violet-500' },
  completed: { label: 'Completed', short: 'Completed', tone: 'bg-emerald-50 text-emerald-700 ring-emerald-200', dot: 'bg-emerald-500' },
  rejected: { label: 'Declined', short: 'Declined', tone: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500' },
  cancelled: { label: 'Cancelled', short: 'Cancelled', tone: 'bg-slate-100 text-slate-600 ring-slate-200', dot: 'bg-slate-400' },
};
export const ACTIVE_STATUSES = ['confirmed', 'assigned', 'on_the_way', 'arrived', 'in_progress'];
export const LIVE_STATUSES = ['assigned', 'on_the_way', 'arrived', 'in_progress'];

/** Free OSM geocoding. Configurable via VITE_GEOCODER_URL. */
const GEO = import.meta.env.VITE_GEOCODER_URL || 'https://nominatim.openstreetmap.org';
export async function geocode(q) {
  const r = await fetch(`${GEO}/search?format=jsonv2&limit=5&q=${encodeURIComponent(q)}`);
  if (!r.ok) throw new Error('Address search failed');
  return (await r.json()).map((x) => ({ label: x.display_name, lat: Number(x.lat), lng: Number(x.lon) }));
}
export async function reverseGeocode(lat, lng) {
  try {
    const r = await fetch(`${GEO}/reverse?format=jsonv2&lat=${lat}&lng=${lng}&lon=${lng}`);
    const j = await r.json();
    return j.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

export function getPosition(opts = { enableHighAccuracy: true, timeout: 8000 }) {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error('Geolocation not supported'));
    navigator.geolocation.getCurrentPosition((p) => resolve({ lat: p.coords.latitude, lng: p.coords.longitude }), reject, opts);
  });
}

export function distKm(a, b) {
  const R = 6371, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
