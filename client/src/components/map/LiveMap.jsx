import { useEffect, useMemo, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { DEFAULT_CENTER } from '../../lib/utils';

const TOKEN = import.meta.env.VITE_MAPBOX_TOKEN;
const STYLE = import.meta.env.VITE_MAPBOX_STYLE || 'mapbox/streets-v12';

/** Mapbox tiles when a token is configured, otherwise free CARTO/OSM tiles. */
export function Tiles() {
  return TOKEN ? (
    <TileLayer
      url={`https://api.mapbox.com/styles/v1/${STYLE}/tiles/512/{z}/{x}/{y}@2x?access_token=${TOKEN}`}
      tileSize={512} zoomOffset={-1} maxZoom={19}
      attribution='&copy; <a href="https://www.mapbox.com/about/maps/">Mapbox</a> &copy; OpenStreetMap'
    />
  ) : (
    <TileLayer
      url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
      subdomains="abcd" maxZoom={19}
      attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>'
    />
  );
}

const iconCache = {};
export function pinIcon(kind, { pulse = false, label } = {}) {
  const key = `${kind}-${pulse}-${label}`;
  if (iconCache[key]) return iconCache[key];
  const cfg = {
    customer: { bg: 'linear-gradient(135deg,#1D4ED8,#0B1F3A)', svg: '<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-7h6v7"/>' },
    provider: { bg: 'linear-gradient(135deg,#14B8A6,#0E9488)', svg: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.4 2.4-2.1-.6-.6-2.1Z"/>' },
    worker: { bg: 'linear-gradient(135deg,#14B8A6,#1D4ED8)', svg: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>' },
    pick: { bg: 'linear-gradient(135deg,#F43F5E,#BE123C)', svg: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>' },
  }[kind];
  const html = `
    <div style="position:relative;width:44px;height:44px">
      ${pulse ? '<span style="position:absolute;inset:0;border-radius:50%;background:rgba(20,184,166,.45)" class="animate-pulseRing"></span>' : ''}
      <div style="position:absolute;inset:4px;border-radius:50%;background:${cfg.bg};display:grid;place-items:center;box-shadow:0 8px 18px -4px rgba(11,31,58,.5);border:3px solid #fff">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${cfg.svg}</svg>
      </div>
      ${label ? `<span style="position:absolute;top:-10px;left:50%;transform:translateX(-50%);background:#0B1F3A;color:#fff;font:600 10px Poppins,sans-serif;padding:2px 7px;border-radius:99px;white-space:nowrap">${label}</span>` : ''}
    </div>`;
  return (iconCache[key] = L.divIcon({ html, className: 'dg-marker', iconSize: [44, 44], iconAnchor: [22, 22], popupAnchor: [0, -20] }));
}

/** A marker that glides smoothly to new positions (live worker movement). */
export function MovingMarker({ position, icon, children }) {
  const ref = useRef(null);
  const from = useRef(position);
  const raf = useRef();
  useEffect(() => {
    const m = ref.current;
    if (!m) return undefined;
    const start = { ...from.current };
    const t0 = performance.now();
    const dur = 1200;
    cancelAnimationFrame(raf.current);
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur);
      const e = k < 0.5 ? 2 * k * k : 1 - ((-2 * k + 2) ** 2) / 2;
      const cur = { lat: start.lat + (position.lat - start.lat) * e, lng: start.lng + (position.lng - start.lng) * e };
      m.setLatLng(cur);
      from.current = cur;
      if (k < 1) raf.current = requestAnimationFrame(step);
    };
    raf.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf.current);
  }, [position.lat, position.lng]);
  return <Marker ref={ref} position={[from.current.lat, from.current.lng]} icon={icon} zIndexOffset={1000}>{children}</Marker>;
}

function FitBounds({ points, padding = 70 }) {
  const map = useMap();
  const key = points.map((p) => `${p.lat.toFixed(3)},${p.lng.toFixed(3)}`).join('|');
  useEffect(() => {
    if (!points.length) return;
    if (points.length === 1) map.setView([points[0].lat, points[0].lng], 14);
    else map.fitBounds(L.latLngBounds(points.map((p) => [p.lat, p.lng])), { padding: [padding, padding], maxZoom: 16 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return null;
}

function ClickPicker({ onPick }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}
function Recenter({ center }) {
  const map = useMap();
  useEffect(() => { if (center) map.setView([center.lat, center.lng], Math.max(map.getZoom(), 14)); }, [center?.lat, center?.lng]); // eslint-disable-line
  return null;
}

/**
 * Generic map.
 * customer / worker: {lat,lng}; workers: [{id,lat,lng,name,...}]; onPick enables click-to-pin.
 */
export default function LiveMap({ customer, worker, workers = [], picked, onPick, onWorkerClick, className = 'h-80', fit = true, route = true, workerLabel }) {
  const points = useMemo(() => [customer, worker, picked, ...workers].filter(Boolean), [customer, worker, picked, workers]);
  const center = customer || picked || worker || DEFAULT_CENTER;
  return (
    <div className={`relative overflow-hidden rounded-2xl ${className}`}>
      <MapContainer center={[center.lat, center.lng]} zoom={13} scrollWheelZoom className="h-full w-full">
        <Tiles />
        {fit && <FitBounds points={points} />}
        {!fit && picked && <Recenter center={picked} />}
        {onPick && <ClickPicker onPick={onPick} />}
        {customer && <Marker position={[customer.lat, customer.lng]} icon={pinIcon('customer', { label: 'You' })}><Popup>Service location</Popup></Marker>}
        {picked && <Marker position={[picked.lat, picked.lng]} icon={pinIcon('pick')} />}
        {worker && <MovingMarker position={worker} icon={pinIcon('provider', { pulse: true, label: workerLabel })}><Popup>Your professional</Popup></MovingMarker>}
        {route && customer && worker && <Polyline positions={[[worker.lat, worker.lng], [customer.lat, customer.lng]]} pathOptions={{ color: '#14B8A6', weight: 4, dashArray: '2 10', lineCap: 'round' }} />}
        {workers.map((w) => (
          <Marker key={w.id} position={[w.lat, w.lng]} icon={pinIcon('worker')} eventHandlers={onWorkerClick ? { click: () => onWorkerClick(w) } : undefined}>
            <Popup><strong>{w.name}</strong><br />{w.sub}</Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
