import fs from 'node:fs';
import path from 'node:path';
import { db, setSetting } from './db.js';
import { hashPassword } from './auth.js';

fs.mkdirSync(path.join(process.cwd(), 'data'), { recursive: true });
db.exec(`DELETE FROM payments; DELETE FROM order_items; DELETE FROM orders; DELETE FROM menu_items; DELETE FROM menu_categories;
DELETE FROM tables; DELETE FROM users; DELETE FROM settings;
DELETE FROM sqlite_sequence;`);

const users = [
  ['Yasmin Adel', 'admin@sofra.demo', 'admin1234', 'admin'],
  ['Karim Fouad', 'manager@sofra.demo', 'manager1234', 'manager'],
  ['Hoda Samir', 'waiter@sofra.demo', 'waiter1234', 'waiter'],
  ['Tarek Nabil', 'kitchen@sofra.demo', 'kitchen1234', 'kitchen'],
  ['Mona Sabry', 'waiter2@sofra.demo', 'waiter1234', 'waiter'],
] as const;
const addUser = db.prepare('INSERT INTO users (name,email,password_hash,role) VALUES (?,?,?,?)');
for (const [name, email, pw, role] of users) addUser.run(name, email, hashPassword(pw), role);

const tables: [string, number, string][] = [
  ['T1', 2, 'Main'], ['T2', 2, 'Main'], ['T3', 4, 'Main'], ['T4', 4, 'Main'],
  ['T5', 6, 'Main'], ['T6', 6, 'Main'], ['T7', 4, 'Terrace'], ['T8', 4, 'Terrace'],
  ['T9', 2, 'Terrace'], ['T10', 8, 'Terrace'], ['B1', 2, 'Bar'], ['B2', 2, 'Bar'],
];
const addTable = db.prepare('INSERT INTO tables (name, seats, zone) VALUES (?,?,?)');
tables.forEach((t) => addTable.run(...t));

const categories: [string, string, 'kitchen' | 'bar'][] = [
  ['Mezze', 'مقبلات', 'kitchen'],
  ['Grill', 'مشويات', 'kitchen'],
  ['Pasta & rice', 'مكرونة وأرز', 'kitchen'],
  ['Desserts', 'حلويات', 'kitchen'],
  ['Drinks', 'مشروبات', 'bar'],
];
const addCat = db.prepare('INSERT INTO menu_categories (name,name_ar,station,sort) VALUES (?,?,?,?)');
categories.forEach(([en, ar, st], i) => addCat.run(en, ar, st, i));

type Item = [string, string, number, number, 'kitchen' | 'bar', number];
// name, name_ar, categoryIndex, price, station, prep
const items: Item[] = [
  ['Hummus', 'حمص', 0, 65, 'kitchen', 5],
  ['Baba ghanoush', 'بابا غنوج', 0, 70, 'kitchen', 6],
  ['Tabbouleh', 'تبولة', 0, 75, 'kitchen', 7],
  ['Grilled halloumi', 'حلومي مشوي', 0, 95, 'kitchen', 8],
  ['Mixed grill', 'مشويات مشكلة', 1, 320, 'kitchen', 22],
  ['Kofta kebab', 'كباب كفتة', 1, 210, 'kitchen', 18],
  ['Shish tawook', 'شيش طاووق', 1, 195, 'kitchen', 18],
  ['Lamb chops', 'ريش ضاني', 1, 360, 'kitchen', 25],
  ['Sea bass', 'قشر بياض', 1, 280, 'kitchen', 20],
  ['Penne arrabbiata', 'بيني أرابياتا', 2, 140, 'kitchen', 14],
  ['Seafood risotto', 'ريزوتو بحري', 2, 230, 'kitchen', 20],
  ['Rice with nuts', 'أرز بالمكسرات', 2, 85, 'kitchen', 10],
  ['Om Ali', 'أم علي', 3, 95, 'kitchen', 8],
  ['Basbousa', 'بسبوسة', 3, 70, 'kitchen', 6],
  ['Chocolate fondant', 'فوندان شوكولاتة', 3, 110, 'kitchen', 10],
  ['Mint lemonade', 'ليمون بالنعناع', 4, 55, 'bar', 3],
  ['Hibiscus', 'كركديه', 4, 45, 'bar', 3],
  ['Turkish coffee', 'قهوة تركي', 4, 40, 'bar', 4],
  ['Espresso', 'إسبريسو', 4, 45, 'bar', 2],
  ['Still water', 'مياه معدنية', 4, 20, 'bar', 1],
  ['Mango juice', 'عصير مانجو', 4, 60, 'bar', 3],
];
const addItem = db.prepare(`INSERT INTO menu_items (category_id,name,name_ar,price,station,prep_minutes,available,description)
  VALUES (?,?,?,?,?,?,?,?)`);
items.forEach(([name, nameAr, cat, price, station, prep], i) => {
  addItem.run(cat + 1, name, nameAr, price, station, prep, i === 19 ? 0 : 1, null);
});

setSetting('restaurant_name', 'Sofra Demo Kitchen');
setSetting('restaurant_name_ar', 'سفرة المطبخ التجريبي');
setSetting('address', '18 El Geish Rd, Alexandria');
setSetting('phone', '+20 3 555 0199');
setSetting('service_charge', '12');
setSetting('currency', 'EGP');
setSetting('receipt_footer', 'Service charge 12% is included. Thank you for dining with us.');
setSetting('kitchen_alerts', '1');

const addOrder = db.prepare(`INSERT INTO orders (code,table_id,guests,status,waiter_id,notes,opened_at,closed_at)
  VALUES (?,?,?,?,?,?,?,?)`);
const addOrderItem = db.prepare(`INSERT INTO order_items (order_id,menu_item_id,name,qty,price,station,status,created_at)
  VALUES (?,?,?,?,?,?,?,?)`);
const addPayment = db.prepare('INSERT INTO payments (order_id,amount,tip,method,created_at) VALUES (?,?,?,?,?)');

const rand = (n: number) => Math.floor(Math.random() * n);
const pick = () => items[rand(items.length)];

let code = 1000;
// past, paid orders
for (let day = 12; day >= 1; day--) {
  const count = 4 + rand(5);
  for (let i = 0; i < count; i++) {
    const when = new Date();
    when.setDate(when.getDate() - day);
    when.setHours(13 + rand(9), rand(60), 0, 0);
    const closed = new Date(when.getTime() + (45 + rand(40)) * 60000);
    const orderInfo = addOrder.run(`#${++code}`, 1 + rand(tables.length), 1 + rand(5), 'paid', 3 + rand(3) === 3 ? 3 : 5,
      null, when.toISOString(), closed.toISOString());
    const orderId = Number(orderInfo.lastInsertRowid);
    let total = 0;
    const lines = 2 + rand(4);
    for (let l = 0; l < lines; l++) {
      const [name, , , price, station] = pick();
      const qty = 1 + rand(2);
      addOrderItem.run(orderId, null, name, qty, price, station, 'served', when.toISOString());
      total += qty * price;
    }
    const method = ['cash', 'card', 'wallet'][rand(3)];
    addPayment.run(orderId, Math.round(total * 1.12 * 100) / 100, rand(3) === 0 ? 20 : 0, method, closed.toISOString());
  }
}

// open orders, live service
const openPlan: [number, number, number, string, string[]][] = [
  [3, 4, 5, 'open', ['Mixed grill', 'Hummus', 'Mint lemonade', 'Rice with nuts']],
  [5, 6, 5, 'open', ['Shish tawook', 'Tabbouleh', 'Hibiscus', 'Basbousa']],
  [8, 4, 3, 'open', ['Kofta kebab', 'Baba ghanoush', 'Still water']],
  [11, 2, 3, 'open', ['Penne arrabbiata', 'Espresso']],
];
const statuses = ['preparing', 'ready', 'pending', 'served'];
for (const [tableId, guests, waiter, status, names] of openPlan) {
  const when = new Date();
  when.setHours(when.getHours() - 1, rand(50), 0, 0);
  const info = addOrder.run(`#${++code}`, tableId, guests, status, waiter, null, when.toISOString(), null);
  const orderId = Number(info.lastInsertRowid);
  names.forEach((n, idx) => {
    const item = items.find((i) => i[0] === n)!;
    addOrderItem.run(orderId, null, item[0], 1, item[3], item[4], statuses[idx % statuses.length], when.toISOString());
  });
  db.prepare("UPDATE tables SET status='seated' WHERE id=?").run(tableId);
}

console.log('Seeded', {
  users: (db.prepare('SELECT COUNT(*) c FROM users').get() as { c: number }).c,
  tables: (db.prepare('SELECT COUNT(*) c FROM tables').get() as { c: number }).c,
  items: (db.prepare('SELECT COUNT(*) c FROM menu_items').get() as { c: number }).c,
  orders: (db.prepare('SELECT COUNT(*) c FROM orders').get() as { c: number }).c,
  open: (db.prepare("SELECT COUNT(*) c FROM orders WHERE status='open'").get() as { c: number }).c,
});
