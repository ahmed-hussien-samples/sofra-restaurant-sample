// Demo-only token helper (not a real JWT, not secure). Good enough for a browser-only sample.
const enc = (o: unknown) => btoa(unescape(encodeURIComponent(JSON.stringify(o))));
const dec = (s: string) => JSON.parse(decodeURIComponent(escape(atob(s))));
function ttl(v: string | number | undefined) {
  if (typeof v === 'number') return v * 1000;
  const m = /^(\d+)([smhd])$/.exec(v || '12h'); const n = m ? Number(m[1]) : 12;
  return n * ({ s: 1e3, m: 6e4, h: 36e5, d: 864e5 } as Record<string, number>)[m ? m[2] : 'h'];
}
const jwt = {
  sign(payload: Record<string, unknown>, secret: string, opts: { expiresIn?: string | number } = {}) {
    return 'demo.' + enc({ ...payload, exp: Date.now() + ttl(opts.expiresIn), s: secret.length }) + '.sig';
  },
  verify(token: string, _secret: string) {
    const parts = String(token).split('.');
    if (parts[0] !== 'demo' || parts.length !== 3) throw new Error('invalid token');
    const p = dec(parts[1]);
    if (p.exp < Date.now()) throw new Error('jwt expired');
    const { exp: _e, s: _s, ...rest } = p; return rest;
  },
};
export default jwt;
