import axios from 'axios';

export const TOKEN_KEY = 'dg_token';
const base = import.meta.env.VITE_API_URL || '';

export const api = axios.create({ baseURL: `${base}/api` });

api.interceptors.request.use((cfg) => {
  const t = localStorage.getItem(TOKEN_KEY);
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

api.interceptors.response.use(
  (r) => r,
  (err) => {
    if (err.response?.status === 401 && localStorage.getItem(TOKEN_KEY)) {
      localStorage.removeItem(TOKEN_KEY);
      if (!location.pathname.startsWith('/login')) location.href = '/login?expired=1';
    }
    return Promise.reject(err);
  }
);

/** Normalised error → { message, fields } */
export function parseError(err) {
  const d = err?.response?.data;
  return {
    message: d?.message || (err?.code === 'ERR_NETWORK' ? 'Cannot reach the server. Is the backend running?' : err?.message || 'Something went wrong'),
    fields: d?.details && typeof d.details === 'object' ? d.details : {},
  };
}

export const assetUrl = (p) => (!p ? null : p.startsWith('http') ? p : `${base}${p}`);
export const SOCKET_URL = base || undefined;
