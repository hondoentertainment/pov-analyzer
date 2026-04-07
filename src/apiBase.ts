/**
 * Optional absolute API origin for split deployments.
 * Build with e.g. `VITE_API_BASE_URL=https://api.example.com` (no trailing slash).
 * Leave unset for same-origin `/api` (Vite dev proxy or Express static + API).
 */
export function apiUrl(path: string): string {
  const raw = import.meta.env.VITE_API_BASE_URL as string | undefined;
  const base = typeof raw === 'string' ? raw.replace(/\/$/, '') : '';
  const p = path.startsWith('/') ? path : `/${path}`;
  return base ? `${base}${p}` : p;
}
