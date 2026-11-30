import { handle } from '@/backend-entry';
const TOKEN_KEY = 'sofra.token';

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getToken();
  const res = await handle(
    (init.method || 'GET').toUpperCase(),
    '/api' + path,
    init.body ? JSON.parse(String(init.body)) : undefined,
    token ? { Authorization: 'Bearer ' + token } : {},
  );
  if (res.status < 200 || res.status >= 300) {
    throw new ApiError(res.body?.error || 'Request failed (' + res.status + ')', res.status);
  }
  return res.body as T;
}

export const api = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body ?? {}) }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body: JSON.stringify(body ?? {}) }),
  del: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  patch: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PATCH', body: JSON.stringify(body ?? {}) }),
};
