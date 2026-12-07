import { useCallback, useEffect, useState } from 'react';
import { api, parseError } from './api';
import { useSocket, useSocketEvent } from '../context/SocketContext';

/**
 * Live view of one booking: joins its socket room and tracks the provider's
 * position + ETA. `onUpdate(booking)` fires whenever the booking changes.
 */
export function useBookingLive(bookingId, initialTracking, onUpdate) {
  const { socket, connected } = useSocket();
  const [live, setLive] = useState(initialTracking || null);
  useEffect(() => { if (initialTracking) setLive((p) => p || initialTracking); }, [initialTracking?.lat, initialTracking?.lng]); // eslint-disable-line
  useEffect(() => {
    if (!socket || !bookingId) return undefined;
    socket.emit('booking:join', bookingId);
    return () => socket.emit('booking:leave', bookingId);
  }, [socket, bookingId, connected]);
  useSocketEvent('booking:location', (p) => { if (p.bookingId === bookingId) setLive(p); });
  useSocketEvent('booking:updated', (b) => { if (b._id === bookingId) onUpdate?.(b); });
  return live;
}

/** Tiny data-fetching hook with loading / error / reload. */
export function useFetch(url, params, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const load = useCallback(async (silent = false) => {
    if (!url) return;
    if (!silent) setLoading(true);
    setError(null);
    try {
      const r = await api.get(url, { params });
      setData(r.data);
    } catch (e) {
      setError(parseError(e).message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, JSON.stringify(params), ...deps]);
  useEffect(() => { load(); }, [load]);
  return { data, loading, error, reload: load, setData };
}
