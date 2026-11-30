// Minimal in-browser stand-in for Express. Just enough routing for the demo backend: use/get/post/put/patch/delete,
// path params, query strings, JSON bodies, and a handle() entry point the UI calls instead of fetch().
type Handler = (req: any, res: any, next?: (err?: unknown) => void) => unknown;
type Route = { method: string; keys: string[]; re: RegExp; handlers: Handler[] };

function compile(path: string) {
  const keys: string[] = [];
  const src = path.replace(/\/+$/, '').replace(/:([A-Za-z0-9_]+)/g, (_m, k) => { keys.push(k); return '([^/]+)'; });
  return { keys, re: new RegExp('^' + src + '/?$') };
}

function express() {
  const middleware: Handler[] = [];
  const routes: Route[] = [];
  const add = (method: string) => (path: string, ...handlers: Handler[]) => {
    const { keys, re } = compile(path);
    routes.push({ method, keys, re, handlers });
  };
  const app: any = {
    use: (fn: Handler) => { middleware.push(fn); },
    get: add('GET'), post: add('POST'), put: add('PUT'), patch: add('PATCH'), delete: add('DELETE'),
    listen: () => undefined,
    async handle(method: string, url: string, body?: unknown, headers: Record<string, string> = {}) {
      const u = new URL(url, 'http://demo.local');
      const lower: Record<string, string> = {};
      for (const [k, v] of Object.entries(headers)) lower[k.toLowerCase()] = v;
      const req: any = {
        method: method.toUpperCase(), url, path: u.pathname, headers: lower, params: {},
        query: Object.fromEntries(u.searchParams.entries()), body: body === undefined ? {} : JSON.parse(JSON.stringify(body)),
        header: (n: string) => lower[n.toLowerCase()],
        get: (n: string) => lower[n.toLowerCase()],
      };
      let status = 200; let payload: unknown; let done = false;
      let resolve!: (v: { status: number; body: any }) => void;
      const finished = new Promise<{ status: number; body: any }>(r => { resolve = r; });
      const res: any = {
        status(c: number) { status = c; return res; },
        json(b: unknown) { if (!done) { done = true; payload = b === undefined ? null : JSON.parse(JSON.stringify(b)); resolve({ status, body: payload }); } return res; },
        send(b: unknown) { return res.json(b); },
        sendStatus(c: number) { status = c; return res.json({}); },
        end() { return res.json({}); },
        set() { return res; }, setHeader() { return res; }, header() { return res; },
      };
      const route = routes.find(r => r.method === req.method && r.re.test(u.pathname));
      if (!route) { res.status(404).json({ error: 'Not found' }); return finished; }
      const m = route.re.exec(u.pathname)!;
      route.keys.forEach((k, i) => { req.params[k] = decodeURIComponent(m[i + 1]); });
      const chain = [...middleware, ...route.handlers];
      const run = async (i: number): Promise<void> => {
        if (done || i >= chain.length) return;
        let nexted = false;
        await chain[i](req, res, (err?: unknown) => { nexted = true; if (err) throw err; });
        if (nexted) await run(i + 1);
      };
      try { await run(0); } catch (e) { console.error(e); if (!done) res.status(500).json({ error: 'Server error' }); }
      if (!done) res.json({});
      return finished;
    },
  };
  return app;
}
express.json = () => (req: any, _res: any, next: any) => next();
express.Router = () => { throw new Error('Router is not supported in the demo shim'); };
export default express;
export type Request = any; export type Response = any; export type NextFunction = any;
