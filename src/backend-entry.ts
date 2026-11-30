// Browser-only backend entry. The original Express + SQLite API runs in the page through small shims
// (src/shims): sql.js stands in for SQLite, and an in-page router stands in for Express.
import { db } from './backend/db';
import { app } from './backend/app';

let ready: Promise<void> | null = null;
async function init() {
  const row = db.prepare('SELECT count(*) AS n FROM users').get() as { n: number };
  if (!row.n) {
    const m: any = await import('./backend/seed');
    if (typeof m.seed === 'function') m.seed(db);
  }
}
export function initBackend() { return (ready ||= init()); }
export function resetDemoData() {
  try { Object.keys(localStorage).filter(k => k.startsWith('demo-db-v1:')).forEach(k => localStorage.removeItem(k)); } catch { /* ignore */ }
  location.reload();
}
export async function handle(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
  await initBackend();
  return (app as any).handle(method, url, body, headers) as Promise<{ status: number; body: any }>;
}
