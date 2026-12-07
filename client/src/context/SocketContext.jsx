import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import toast from 'react-hot-toast';
import { api, SOCKET_URL, TOKEN_KEY } from '../lib/api';
import { useAuth } from './AuthContext';

const SocketContext = createContext({ socket: null, notifications: [], unread: 0 });
export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }) {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [connected, setConnected] = useState(false);
  const ref = useRef(null);

  const loadNotifications = useCallback(async () => {
    try {
      const { data } = await api.get('/users/notifications');
      setNotifications(data.notifications);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    if (!user) {
      ref.current?.disconnect();
      ref.current = null; setSocket(null); setNotifications([]);
      return undefined;
    }
    const s = io(SOCKET_URL, { auth: { token: localStorage.getItem(TOKEN_KEY) }, transports: ['websocket', 'polling'] });
    ref.current = s; setSocket(s);
    s.on('connect', () => setConnected(true));
    s.on('disconnect', () => setConnected(false));
    s.on('notification:new', (n) => {
      setNotifications((prev) => [n, ...prev]);
      toast(n.title, { icon: '🔔' });
    });
    loadNotifications();
    return () => { s.disconnect(); };
  }, [user?._id, loadNotifications]);

  const markAllRead = async () => {
    setNotifications((p) => p.map((n) => ({ ...n, read: true })));
    await api.patch('/users/notifications/read-all').catch(() => {});
  };
  const markRead = async (id) => {
    setNotifications((p) => p.map((n) => (n._id === id ? { ...n, read: true } : n)));
    await api.patch(`/users/notifications/${id}/read`).catch(() => {});
  };

  const unread = notifications.filter((n) => !n.read).length;
  return (
    <SocketContext.Provider value={{ socket, connected, notifications, unread, markAllRead, markRead, reloadNotifications: loadNotifications }}>
      {children}
    </SocketContext.Provider>
  );
}

/** Subscribe to a socket event for the lifetime of a component */
export function useSocketEvent(event, handler) {
  const { socket } = useSocket();
  const h = useRef(handler);
  h.current = handler;
  useEffect(() => {
    if (!socket) return undefined;
    const fn = (...a) => h.current(...a);
    socket.on(event, fn);
    return () => socket.off(event, fn);
  }, [socket, event]);
}
