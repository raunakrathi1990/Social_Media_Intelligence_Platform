/**
 * Browser API base for the Vercel multi-service layout.
 *
 * Public traffic to `/api/*` is rewritten to the `backend` service, so the
 * SPA should use same-origin relative paths (default). Set `VITE_API_URL`
 * only for split-port local/docker (e.g. http://localhost:8000).
 *
 * Service bindings are not used here: Vite ships static client JS, and
 * bindings resolve only in server-side functions at runtime.
 */
const raw = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export const API_BASE = raw;

export function apiUrl(path) {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return API_BASE ? `${API_BASE}${normalized}` : normalized;
}

export async function apiFetch(path, init) {
  return fetch(apiUrl(path), init);
}
