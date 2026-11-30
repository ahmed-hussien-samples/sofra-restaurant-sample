import express from 'express';
import cors from 'cors';
import { z } from 'zod';
import { db, getSetting, setSetting } from './db.js';
import { authenticate, requireRole, findUserByEmail, verifyPassword, signToken } from './auth.js';

export const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

const round2 = (n: number) => Math.round(n * 100) / 100;
const today = () => new Date().toISOString().slice(0, 10);

/* ---------------------------------- auth --------------------------------- */

app.post('/api/auth/login', (req, res) => {
  const parsed = z.object({ email: z.string().email(), password: z.string().min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Email and password are required' });
  const user = findUserByEmail(parsed.data.email);
  if (!user || !verifyPassword(parsed.data.password, user.password_hash)) {
    return res.status(401).json({ error: 'Wrong email or password' });
  }
  const safe = { id: user.id, name: user.name, email: user.email, role: user.role };
  res.json({ token: signToken(safe), user: safe });
});

app.get('/api/auth/me', authenticate, (req, res) => res.json({ user: req.user }));

/* -------------------------------- dashboard ------------------------------ */

app.get('/api/dashboard', authenticate, (_req, res) => {
  const day = today();
  const rev = db.prepare(`SELECT COALESCE(SUM(p.amount),0) AS total, COUNT(DISTINCT p.order_id) AS orders, COALESCE(SUM(p.tip),0) AS tips
    FROM payments p WHERE date(p.created_at)=?`).get(day) as { total: number; orders: number; tips: number };
  const open = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE status='open'").get() as { c: number };
  const seated = db.prepare("SELECT COUNT(*) AS c FROM tables WHERE status='seated'").get() as { c: number };
  const tables = db.prepare('SELECT COUNT(*) AS c FROM tables').get() as { c: number };
  const queue = db.prepare("SELECT COUNT(*) AS c FROM order_items WHERE status IN ('pending','preparing')").get() as { c: number };
  const guests = db.prepare('SELECT COALESCE(SUM(guests),0) AS g FROM orders WHERE date(opened_at)=?').get(day) as { g: number };
  const top = db.prepare(`SELECT oi.name, SUM(oi.qty) AS qty, SUM(oi.qty*oi.price) AS revenue FROM order_items oi
    JOIN orders o ON o.id=oi.order_id WHERE oi.status != 'void' AND date(o.opened_at) >= date('now','-6 days')
    GROUP BY oi.name ORDER BY revenue DESC LIMIT 5`).all();
  const recent = db.prepare(`SELECT o.id, o.code, o.status, o.guests, o.opened_at, t.name AS table_name, u.name AS waiter,
    (SELECT COALESCE(SUM(qty*price),0) FROM order_items WHERE order_id=o.id AND status!='void') AS total
    FROM orders o LEFT JOIN tables t ON t.id=o.table_id LEFT JOIN users u ON u.id=o.waiter_id
    ORDER BY o.id DESC LIMIT 6`).all();
  const week = db.prepare(`SELECT date(created_at) AS day, SUM(amount) AS total FROM payments
    WHERE date(created_at) >= date('now','-13 days') GROUP BY 1 ORDER BY 1`).all();
  res.json({
    today: { revenue: round2(rev.total), orders: rev.orders, tips: round2(rev.tips), guests: guests.g },
    openOrders: open.c, tables: { seated: seated.c, total: tables.c }, kitchenQueue: queue.c,
    topItems: top, recentOrders: recent, revenueByDay: week,
  });
});

/* --------------------------------- tables -------------------------------- */

app.get('/api/tables', authenticate, (_req, res) => {
  res.json(db.prepare(`SELECT t.*, o.id AS order_id, o.code AS order_code, o.guests,
    (SELECT COALESCE(SUM(qty*price),0) FROM order_items WHERE order_id=o.id AND status!='void') AS total
    FROM tables t LEFT JOIN orders o ON o.table_id=t.id AND o.status='open' ORDER BY t.zone, t.name`).all());
});

app.post('/api/tables', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const parsed = z.object({ name: z.string().min(1), seats: z.number().int().positive().default(2), zone: z.string().default('Main') }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Table name is required' });
  const info = db.prepare('INSERT INTO tables (name, seats, zone) VALUES (?,?,?)').run(parsed.data.name, parsed.data.seats, parsed.data.zone);
  res.status(201).json(db.prepare('SELECT * FROM tables WHERE id=?').get(info.lastInsertRowid));
});

app.patch('/api/tables/:id', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM tables WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!current) return res.status(404).json({ error: 'Table not found' });
  const parsed = z.object({ name: z.string().min(1).optional(), seats: z.number().int().positive().optional(), zone: z.string().optional(), status: z.enum(['free', 'seated', 'reserved']).optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check the table fields' });
  const d = { ...current, ...parsed.data };
  db.prepare('UPDATE tables SET name=?, seats=?, zone=?, status=? WHERE id=?').run(d.name as string, d.seats as number, d.zone as string, d.status as string, id);
  res.json(db.prepare('SELECT * FROM tables WHERE id=?').get(id));
});

app.delete('/api/tables/:id', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const id = Number(req.params.id);
  const busy = db.prepare("SELECT COUNT(*) AS c FROM orders WHERE table_id=? AND status='open'").get(id) as { c: number };
  if (busy.c) return res.status(409).json({ error: 'That table has an open order' });
  const info = db.prepare('DELETE FROM tables WHERE id=?').run(id);
  if (!info.changes) return res.status(404).json({ error: 'Table not found' });
  res.json({ ok: true });
});

/* ---------------------------------- menu --------------------------------- */

app.get('/api/menu', authenticate, (_req, res) => {
  const categories = db.prepare('SELECT * FROM menu_categories ORDER BY sort, name').all();
  const items = db.prepare('SELECT * FROM menu_items ORDER BY name').all();
  res.json({ categories, items });
});

app.post('/api/menu/categories', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const parsed = z.object({ name: z.string().min(1), name_ar: z.string().min(1), station: z.enum(['kitchen', 'bar']).default('kitchen') }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Name in both languages is required' });
  const info = db.prepare('INSERT INTO menu_categories (name, name_ar, station) VALUES (?,?,?)').run(parsed.data.name, parsed.data.name_ar, parsed.data.station);
  res.status(201).json(db.prepare('SELECT * FROM menu_categories WHERE id=?').get(info.lastInsertRowid));
});

const itemSchema = z.object({
  name: z.string().min(1), name_ar: z.string().min(1), description: z.string().optional().nullable(),
  price: z.number().min(0), category_id: z.number().int().positive().optional().nullable(),
  station: z.enum(['kitchen', 'bar']).default('kitchen'), prep_minutes: z.number().int().min(0).default(10),
  available: z.boolean().default(true),
});

app.post('/api/menu/items', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const parsed = itemSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check the item fields' });
  const d = parsed.data;
  const info = db.prepare(`INSERT INTO menu_items (category_id,name,name_ar,description,price,station,prep_minutes,available)
    VALUES (?,?,?,?,?,?,?,?)`).run(d.category_id ?? null, d.name, d.name_ar, d.description ?? null, d.price, d.station, d.prep_minutes, d.available ? 1 : 0);
  res.status(201).json(db.prepare('SELECT * FROM menu_items WHERE id=?').get(info.lastInsertRowid));
});

app.patch('/api/menu/items/:id', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const id = Number(req.params.id);
  const current = db.prepare('SELECT * FROM menu_items WHERE id=?').get(id) as Record<string, unknown> | undefined;
  if (!current) return res.status(404).json({ error: 'Item not found' });
  const parsed = itemSchema.partial().safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check the item fields' });
  const d = { ...current, ...parsed.data } as Record<string, unknown>;
  db.prepare(`UPDATE menu_items SET category_id=?,name=?,name_ar=?,description=?,price=?,station=?,prep_minutes=?,available=? WHERE id=?`)
    .run((d.category_id as number) ?? null, d.name as string, d.name_ar as string, (d.description as string) ?? null, d.price as number, d.station as string, d.prep_minutes as number, d.available ? 1 : 0, id);
  res.json(db.prepare('SELECT * FROM menu_items WHERE id=?').get(id));
});

app.delete('/api/menu/items/:id', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const info = db.prepare('DELETE FROM menu_items WHERE id=?').run(Number(req.params.id));
  if (!info.changes) return res.status(404).json({ error: 'Item not found' });
  res.json({ ok: true });
});

/* --------------------------------- orders -------------------------------- */

function orderTotal(orderId: number) {
  const row = db.prepare("SELECT COALESCE(SUM(qty*price),0) AS total FROM order_items WHERE order_id=? AND status!='void'").get(orderId) as { total: number };
  return round2(row.total);
}

function nextCode() {
  const row = db.prepare('SELECT code FROM orders ORDER BY id DESC LIMIT 1').get() as { code: string } | undefined;
  const n = row ? Number(row.code.replace(/\D/g, '')) + 1 : 1041;
  return `#${n}`;
}

app.get('/api/orders', authenticate, (req, res) => {
  const status = String(req.query.status || 'open');
  const limit = Math.min(Number(req.query.limit || 60), 200);
  res.json(db.prepare(`SELECT o.*, t.name AS table_name, u.name AS waiter,
    (SELECT COALESCE(SUM(qty*price),0) FROM order_items WHERE order_id=o.id AND status!='void') AS total,
    (SELECT COUNT(*) FROM order_items WHERE order_id=o.id AND status!='void') AS items
    FROM orders o LEFT JOIN tables t ON t.id=o.table_id LEFT JOIN users u ON u.id=o.waiter_id
    WHERE (? = 'all' OR o.status = ?) ORDER BY o.id DESC LIMIT ?`).all(status, status, limit));
});

app.get('/api/orders/:id', authenticate, (req, res) => {
  const order = db.prepare(`SELECT o.*, t.name AS table_name, u.name AS waiter FROM orders o
    LEFT JOIN tables t ON t.id=o.table_id LEFT JOIN users u ON u.id=o.waiter_id WHERE o.id=?`).get(Number(req.params.id));
  if (!order) return res.status(404).json({ error: 'Order not found' });
  const items = db.prepare('SELECT * FROM order_items WHERE order_id=? ORDER BY id').all(Number(req.params.id));
  const payments = db.prepare('SELECT * FROM payments WHERE order_id=? ORDER BY id').all(Number(req.params.id));
  res.json({ order, items, payments, total: orderTotal(Number(req.params.id)) });
});

app.post('/api/orders', authenticate, requireRole('admin', 'manager', 'waiter'), (req, res) => {
  const parsed = z.object({ table_id: z.number().int().positive(), guests: z.number().int().min(1).default(2), notes: z.string().optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Pick a table first' });
  const table = db.prepare('SELECT * FROM tables WHERE id=?').get(parsed.data.table_id) as { id: number } | undefined;
  if (!table) return res.status(404).json({ error: 'Table not found' });
  const existing = db.prepare("SELECT id FROM orders WHERE table_id=? AND status='open'").get(parsed.data.table_id);
  if (existing) return res.status(409).json({ error: 'That table already has an open order' });
  const tx = db.transaction(() => {
    const info = db.prepare('INSERT INTO orders (code, table_id, guests, waiter_id, notes) VALUES (?,?,?,?,?)')
      .run(nextCode(), parsed.data.table_id, parsed.data.guests, req.user!.id, parsed.data.notes ?? null);
    db.prepare("UPDATE tables SET status='seated' WHERE id=?").run(parsed.data.table_id);
    return Number(info.lastInsertRowid);
  });
  const id = tx();
  res.status(201).json(db.prepare('SELECT * FROM orders WHERE id=?').get(id));
});

app.post('/api/orders/:id/items', authenticate, requireRole('admin', 'manager', 'waiter'), (req, res) => {
  const orderId = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(orderId) as { status: string } | undefined;
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'open') return res.status(409).json({ error: 'That order is closed' });
  const parsed = z.object({ items: z.array(z.object({ menu_item_id: z.number().int().positive(), qty: z.number().positive().default(1), notes: z.string().optional() })).min(1) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Add at least one item' });
  const insert = db.prepare('INSERT INTO order_items (order_id, menu_item_id, name, qty, price, station, notes) VALUES (?,?,?,?,?,?,?)');
  const tx = db.transaction(() => {
    for (const line of parsed.data.items) {
      const item = db.prepare('SELECT * FROM menu_items WHERE id=? AND available=1').get(line.menu_item_id) as
        | { id: number; name: string; price: number; station: string } | undefined;
      if (!item) throw new Error('An item on that order is no longer available');
      insert.run(orderId, item.id, item.name, line.qty, item.price, item.station, line.notes ?? null);
    }
  });
  try { tx(); } catch (e) { return res.status(400).json({ error: (e as Error).message }); }
  res.status(201).json({ ok: true, total: orderTotal(orderId) });
});

app.patch('/api/orders/:id/items/:itemId', authenticate, (req, res) => {
  const orderId = Number(req.params.id);
  const itemId = Number(req.params.itemId);
  const parsed = z.object({ status: z.enum(['pending', 'preparing', 'ready', 'served', 'void']), qty: z.number().positive().optional() }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Unknown item status' });
  const item = db.prepare('SELECT * FROM order_items WHERE id=? AND order_id=?').get(itemId, orderId) as { status: string } | undefined;
  if (!item) return res.status(404).json({ error: 'Item not found on that order' });
  if (parsed.data.status === 'void' && !['admin', 'manager'].includes(req.user!.role)) {
    return res.status(403).json({ error: 'Only a manager can void an item' });
  }
  db.prepare('UPDATE order_items SET status=?, qty=COALESCE(?, qty) WHERE id=?').run(parsed.data.status, parsed.data.qty ?? null, itemId);
  res.json({ ok: true, total: orderTotal(orderId) });
});

app.post('/api/orders/:id/pay', authenticate, requireRole('admin', 'manager', 'waiter'), (req, res) => {
  const orderId = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(orderId) as { status: string; table_id: number | null } | undefined;
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'open') return res.status(409).json({ error: 'That order is already closed' });
  const parsed = z.object({
    method: z.enum(['cash', 'card', 'wallet']).default('cash'),
    tip: z.number().min(0).default(0),
    service: z.number().min(0).default(0),
    amount: z.number().min(0).optional(),
  }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Check the payment' });
  const total = orderTotal(orderId);
  if (total <= 0) return res.status(400).json({ error: 'There is nothing to charge on that order' });
  const service = round2(parsed.data.service);
  const tip = round2(parsed.data.tip);
  const due = round2(total + service + tip);
  const amount = round2(parsed.data.amount ?? due);
  if (amount + 0.001 < due) return res.status(400).json({ error: 'Paid amount is less than the bill' });
  const tx = db.transaction(() => {
    db.prepare('INSERT INTO payments (order_id, amount, tip, method) VALUES (?,?,?,?)').run(orderId, amount, tip, parsed.data.method);
    db.prepare("UPDATE orders SET status='paid', closed_at=datetime('now') WHERE id=?").run(orderId);
    if (order.table_id) db.prepare("UPDATE tables SET status='free' WHERE id=?").run(order.table_id);
  });
  tx();
  res.json({ ok: true, subtotal: total, service, tip, due, change: round2(amount - due) });
});

app.post('/api/orders/:id/cancel', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const orderId = Number(req.params.id);
  const order = db.prepare('SELECT * FROM orders WHERE id=?').get(orderId) as { status: string; table_id: number | null } | undefined;
  if (!order) return res.status(404).json({ error: 'Order not found' });
  if (order.status !== 'open') return res.status(409).json({ error: 'That order is already closed' });
  const tx = db.transaction(() => {
    db.prepare("UPDATE orders SET status='cancelled', closed_at=datetime('now') WHERE id=?").run(orderId);
    if (order.table_id) db.prepare("UPDATE tables SET status='free' WHERE id=?").run(order.table_id);
  });
  tx();
  res.json({ ok: true });
});

/* --------------------------------- kitchen ------------------------------- */

app.get('/api/kitchen', authenticate, (_req, res) => {
  res.json(db.prepare(`SELECT oi.*, o.code, o.opened_at, t.name AS table_name
    FROM order_items oi JOIN orders o ON o.id=oi.order_id LEFT JOIN tables t ON t.id=o.table_id
    WHERE o.status='open' AND oi.status IN ('pending','preparing','ready')
    ORDER BY oi.created_at, oi.id`).all());
});

/* --------------------------------- reports ------------------------------- */

app.get('/api/reports', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const days = Math.min(Number(req.query.days || 14), 90);
  const daily = db.prepare(`SELECT date(created_at) AS day, COUNT(*) AS payments, SUM(amount) AS total, SUM(tip) AS tips
    FROM payments WHERE date(created_at) >= date('now', ?) GROUP BY 1 ORDER BY 1`).all(`-${days} days`);
  const byStation = db.prepare(`SELECT oi.station AS name, SUM(oi.qty*oi.price) AS total, SUM(oi.qty) AS qty FROM order_items oi
    JOIN orders o ON o.id=oi.order_id WHERE oi.status!='void' AND date(o.opened_at) >= date('now', ?) GROUP BY 1`).all(`-${days} days`);
  const byMethod = db.prepare(`SELECT method AS name, SUM(amount) AS total FROM payments
    WHERE date(created_at) >= date('now', ?) GROUP BY 1`).all(`-${days} days`);
  const top = db.prepare(`SELECT oi.name, SUM(oi.qty) AS qty, SUM(oi.qty*oi.price) AS total FROM order_items oi
    JOIN orders o ON o.id=oi.order_id WHERE oi.status!='void' AND date(o.opened_at) >= date('now', ?)
    GROUP BY 1 ORDER BY total DESC LIMIT 8`).all(`-${days} days`);
  res.json({ days, daily, byStation, byMethod, top });
});

/* -------------------------------- settings ------------------------------- */

app.get('/api/settings', authenticate, (_req, res) => {
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

app.put('/api/settings', authenticate, requireRole('admin', 'manager'), (req, res) => {
  const parsed = z.record(z.string()).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Settings must be text values' });
  const tx = db.transaction(() => { for (const [k, v] of Object.entries(parsed.data)) setSetting(k, v); });
  tx();
  const rows = db.prepare('SELECT key, value FROM settings').all() as { key: string; value: string }[];
  res.json(Object.fromEntries(rows.map((r) => [r.key, r.value])));
});

export { getSetting };
