// Demo-only stand-ins for node:crypto. The "hash" is a cheap deterministic mix, NOT secure. Fine for fake demo logins.
import { Buffer } from 'buffer';
(globalThis as any).Buffer ||= Buffer;
function mix(input: string, len: number) {
  const out = Buffer.alloc(len); let h1 = 0x811c9dc5, h2 = 0x1b873593;
  for (let i = 0; i < input.length; i++) { h1 = Math.imul(h1 ^ input.charCodeAt(i), 16777619); h2 = Math.imul(h2 + input.charCodeAt(i), 2246822519) ^ (h1 >>> 13); }
  for (let i = 0; i < len; i++) { h1 = Math.imul(h1 ^ (h1 >>> 15), 2246822507); h2 = Math.imul(h2 ^ (h2 >>> 13), 3266489909); out[i] = (h1 ^ h2 ^ i) & 255; }
  return out;
}
const api = {
  randomBytes(n: number) { const b = Buffer.alloc(n); crypto.getRandomValues(b); return b; },
  scryptSync(pw: string, salt: string, len: number) { return mix(String(salt) + '|' + String(pw), len); },
  timingSafeEqual(a: Uint8Array, b: Uint8Array) { if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a[i] ^ b[i]; return d === 0; },
  randomUUID() { return crypto.randomUUID(); },
};
export const { randomBytes, scryptSync, timingSafeEqual, randomUUID } = api;
export default api;
