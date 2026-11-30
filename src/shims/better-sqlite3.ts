// better-sqlite3 look-alike on sql.js (SQLite compiled to WebAssembly). Same SQL, same schema, same rules.
// The database lives in memory and is saved to localStorage (debounced) so changes survive a reload.
import initSqlJs from 'sql.js';
import wasmUrl from 'sql.js/dist/sql-wasm.wasm?url';

const SQL = await initSqlJs({ locateFile: () => wasmUrl });
const STORE_KEY = 'demo-db-v1:' + (import.meta.env.BASE_URL || '/');

const norm = (a: any[]) => {
  if (a.length === 1 && a[0] && typeof a[0] === 'object' && !Array.isArray(a[0]) && !(a[0] instanceof Uint8Array)) {
    const o: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(a[0])) o[(/^[@:$]/.test(k) ? '' : '@') + k] = v === undefined ? null : typeof v === 'boolean' ? Number(v) : v;
    return o;
  }
  return a.flat().map(x => (x === undefined ? null : typeof x === 'boolean' ? Number(x) : typeof x === 'bigint' ? Number(x) : x));
};

class Database {
  raw: any; depth = 0; timer: any = null; restored = false;
  constructor(_file?: string) {
    let saved: string | null = null;
    try { saved = localStorage.getItem(STORE_KEY); } catch { /* storage blocked */ }
    if (saved) { try { this.raw = new SQL.Database(Uint8Array.from(atob(saved), c => c.charCodeAt(0))); this.restored = true; } catch { this.raw = null; } }
    if (!this.raw) this.raw = new SQL.Database();
  }
  persist() {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      try { const u: Uint8Array = this.raw.export(); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); localStorage.setItem(STORE_KEY, btoa(s)); } catch { /* too large or blocked */ }
    }, 150);
  }
  exec(sql: string) { this.raw.exec(sql); if (!/^\s*(select|pragma)/i.test(sql)) this.persist(); return this; }
  pragma(sql: string) { try { return this.raw.exec('PRAGMA ' + sql)[0]?.values ?? []; } catch { return []; } }
  prepare(sql: string) {
    const self = this;
    return {
      run(...a: any[]) {
        self.raw.run(sql, norm(a) as any);
        const changes = self.raw.getRowsModified();
        const id = self.raw.exec('SELECT last_insert_rowid()')[0].values[0][0];
        self.persist();
        return { changes, lastInsertRowid: id };
      },
      get(...a: any[]) { const st = self.raw.prepare(sql); try { st.bind(norm(a)); return st.step() ? st.getAsObject() : undefined; } finally { st.free(); } },
      all(...a: any[]) { const st = self.raw.prepare(sql); const out: any[] = []; try { st.bind(norm(a)); while (st.step()) out.push(st.getAsObject()); } finally { st.free(); } return out; },
    };
  }
  transaction<F extends (...args: any[]) => any>(fn: F): F {
    const self = this;
    return ((...args: any[]) => {
      if (self.depth > 0) return fn(...args);
      self.raw.exec('BEGIN'); self.depth++;
      try { const r = fn(...args); self.raw.exec('COMMIT'); return r; }
      catch (e) { self.raw.exec('ROLLBACK'); throw e; }
      finally { self.depth--; self.persist(); }
    }) as F;
  }
  close() {}
}
(Database as any).Database = Database;
export default Database as any;
