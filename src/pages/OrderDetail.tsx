import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, Plus, Search, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { formatMoney, formatTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import type { MenuCategory, MenuItem, Order, OrderItem, Payment } from '@/lib/types';

const itemVariant: Record<string, 'amber' | 'blue' | 'green' | 'slate'> = { pending: 'amber', preparing: 'blue', ready: 'green', served: 'slate', void: 'slate' };

export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { push } = useToast();
  const canManage = user?.role === 'admin' || user?.role === 'manager';
  const [order, setOrder] = useState<Order | null>(null);
  const [items, setItems] = useState<OrderItem[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [menu, setMenu] = useState<{ categories: MenuCategory[]; items: MenuItem[] }>({ categories: [], items: [] });
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [q, setQ] = useState('');
  const [cat, setCat] = useState(0);
  const [payOpen, setPayOpen] = useState(false);
  const [tip, setTip] = useState('');
  const [method, setMethod] = useState<'cash' | 'card' | 'wallet'>('cash');
  const [received, setReceived] = useState('');
  const [done, setDone] = useState<{ due: number; change: number } | null>(null);

  const load = () => {
    api.get<{ order: Order; items: OrderItem[]; payments: Payment[] }>(`/orders/${id}`)
      .then((r) => { setOrder(r.order); setItems(r.items); setPayments(r.payments); })
      .catch(() => navigate('/orders'));
  };
  useEffect(() => { load(); api.get<{ categories: MenuCategory[]; items: MenuItem[] }>('/menu').then(setMenu); api.get<Record<string, string>>('/settings').then(setSettings); }, [id]);

  const subtotal = items.filter((i) => i.status !== 'void').reduce((s, i) => s + i.qty * i.price, 0);
  const serviceRate = Number(settings.service_charge || 0);
  const service = Math.round(subtotal * serviceRate) / 100;
  const tipValue = Number(tip) || 0;
  const due = Math.round((subtotal + service + tipValue) * 100) / 100;
  const paid = method === 'cash' && received ? Number(received) : due;
  const change = Math.max(0, Math.round((paid - due) * 100) / 100);
  const open = order?.status === 'open';

  const shown = useMemo(() => menu.items.filter((i) => i.available && (!q || `${i.name} ${i.name_ar}`.toLowerCase().includes(q.toLowerCase())) && (!cat || i.category_id === cat)), [menu.items, q, cat]);

  async function addItem(item: MenuItem) {
    if (!open) return;
    try { await api.post(`/orders/${id}/items`, { items: [{ menu_item_id: item.id, qty: 1 }] }); load(); }
    catch (e) { push((e as Error).message, 'error'); }
  }
  async function setStatus(item: OrderItem, status: OrderItem['status']) {
    try { await api.patch(`/orders/${id}/items/${item.id}`, { status }); load(); }
    catch (e) { push((e as Error).message, 'error'); }
  }
  async function pay() {
    try {
      const res = await api.post<{ due: number; change: number }>(`/orders/${id}/pay`, { method, tip: tipValue, service, amount: paid });
      setPayOpen(false); setDone(res); load();
    } catch (e) { push((e as Error).message, 'error'); }
  }
  async function cancelOrder() {
    if (!window.confirm(t('orders.cancelConfirm'))) return;
    try { await api.post(`/orders/${id}/cancel`); load(); } catch (e) { push((e as Error).message, 'error'); }
  }

  if (!order) return <p className="py-16 text-center text-sm text-muted-foreground">{t('common.loading')}</p>;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Button variant="ghost" size="sm" asChild><Link to="/orders"><ArrowLeft className="h-4 w-4 rtl:rotate-180" />{t('common.back')}</Link></Button>
        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">{order.code} · {order.table_name}</h1>
          <p className="text-xs text-muted-foreground">{order.guests} {t('common.guests')} · {order.waiter} · {formatTime(order.opened_at, lang)}</p>
        </div>
        <Badge variant={order.status === 'open' ? 'blue' : order.status === 'paid' ? 'green' : 'slate'}>{t(`status.${order.status}` as 'status.open')}</Badge>
        {open && canManage && <Button size="sm" variant="outline" onClick={cancelOrder}>{t('orders.cancel')}</Button>}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0 space-y-4">
          <Card>
            <CardHeader className="flex-row items-center justify-between"><CardTitle>{t('orders.bill')}</CardTitle><span className="text-xs text-muted-foreground">{items.filter((i) => i.status !== 'void').length} {t('common.items')}</span></CardHeader>
            <CardContent className="p-0">
              {items.length === 0 ? <p className="px-5 py-10 text-center text-xs text-muted-foreground">{t('orders.noItems')}</p> : (
                <ul className="divide-y divide-border">
                  {items.map((item) => (
                    <li key={item.id} className={cn('flex items-center gap-3 px-4 py-2.5 sm:px-5', item.status === 'void' && 'opacity-50')}>
                      <div className="min-w-0 flex-1">
                        <p className={cn('truncate text-sm', item.status === 'void' && 'line-through')}>{item.name} <span className="text-muted-foreground">× {item.qty}</span></p>
                        <p className="text-[11px] text-muted-foreground">{formatMoney(item.price, lang)} · {t(`kitchen.${item.station}` as 'kitchen.kitchen')}</p>
                      </div>
                      <Badge variant={itemVariant[item.status]}>{t(`item.${item.status}` as 'item.pending')}</Badge>
                      <span className="w-16 text-end text-sm tabular">{formatMoney(item.qty * item.price, lang)}</span>
                      {open && item.status !== 'void' && (
                        <span className="flex items-center gap-1">
                          {item.status !== 'served' && <Button variant="ghost" size="icon" onClick={() => setStatus(item, item.status === 'pending' ? 'preparing' : item.status === 'preparing' ? 'ready' : 'served')} aria-label="advance"><Check className="h-3.5 w-3.5" /></Button>}
                          {canManage && <Button variant="ghost" size="icon" onClick={() => setStatus(item, 'void')} aria-label={t('orders.void')}><Trash2 className="h-3.5 w-3.5" /></Button>}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>

          {open && (
            <Card>
              <CardHeader><CardTitle>{t('orders.addToOrder')}</CardTitle></CardHeader>
              <CardContent className="space-y-3">
                <div className="relative"><Search className="pointer-events-none absolute start-3 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="ps-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t('common.search')} /></div>
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
                  {[{ id: 0, name: t('common.all'), name_ar: t('common.all') }, ...menu.categories].map((c) => (
                    <button key={c.id} onClick={() => setCat(c.id)} className={cn('shrink-0 rounded-full border px-3 py-1 text-xs font-medium', cat === c.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground hover:bg-muted')}>
                      {lang === 'ar' ? c.name_ar : c.name}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {shown.map((item) => (
                    <button key={item.id} onClick={() => addItem(item)} className="flex min-w-0 items-start justify-between gap-2 rounded-md border border-border p-2.5 text-start hover:border-primary/60 hover:bg-primary-soft/40">
                      <span className="min-w-0">
                        <span className="line-clamp-2 block text-xs font-medium">{lang === 'ar' ? item.name_ar : item.name}</span>
                        <span className="mt-0.5 block text-[11px] tabular text-muted-foreground">{formatMoney(item.price, lang)}</span>
                      </span>
                      <Plus className="mt-0.5 h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                    </button>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>

        <aside className="lg:sticky lg:top-20 lg:self-start">
          <Card>
            <CardHeader><CardTitle>{t('orders.bill')}</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <dl className="space-y-1 text-xs">
                <div className="flex justify-between text-muted-foreground"><dt>{t('orders.subtotal')}</dt><dd className="tabular">{formatMoney(subtotal, lang)}</dd></div>
                <div className="flex justify-between text-muted-foreground"><dt>{t('orders.serviceCharge')} ({serviceRate}%)</dt><dd className="tabular">{formatMoney(service, lang)}</dd></div>
                {payments.map((p) => <div key={p.id} className="flex justify-between text-emerald-700 dark:text-emerald-300"><dt>{t('orders.paid')} · {t(`orders.${p.method}` as 'orders.cash')}</dt><dd className="tabular">{formatMoney(p.amount, lang)}</dd></div>)}
                <div className="flex justify-between border-t border-border pt-2 text-base font-semibold"><dt>{t('common.total')}</dt><dd className="tabular">{formatMoney(subtotal + service, lang)}</dd></div>
              </dl>
              {open ? (
                <Button className="w-full" size="lg" disabled={!subtotal} onClick={() => { setReceived(''); setTip(''); setPayOpen(true); }}>{t('orders.pay')}</Button>
              ) : (
                <p className="rounded-md bg-muted px-3 py-2 text-center text-xs text-muted-foreground">{t('orders.done')}</p>
              )}
            </CardContent>
          </Card>
        </aside>
      </div>

      <Dialog open={payOpen} onOpenChange={setPayOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{t('orders.pay')} · {order.code}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-1.5">
              {(['cash', 'card', 'wallet'] as const).map((m) => (
                <button key={m} onClick={() => setMethod(m)} className={cn('rounded-md border px-2 py-1.5 text-xs font-medium', method === m ? 'border-primary bg-primary-soft text-accent-foreground' : 'border-border text-muted-foreground hover:bg-muted')}>{t(`orders.${m}` as 'orders.cash')}</button>
              ))}
            </div>
            <div className="space-y-1.5"><Label>{t('orders.tip')}</Label><Input type="number" min="0" value={tip} onChange={(e) => setTip(e.target.value)} /></div>
            {method === 'cash' && <div className="space-y-1.5"><Label>{t('orders.received')}</Label><Input type="number" min="0" placeholder={String(due)} value={received} onChange={(e) => setReceived(e.target.value)} /></div>}
            <dl className="space-y-1 rounded-md bg-muted px-3 py-2 text-xs">
              <div className="flex justify-between text-muted-foreground"><dt>{t('orders.subtotal')}</dt><dd className="tabular">{formatMoney(subtotal, lang)}</dd></div>
              <div className="flex justify-between text-muted-foreground"><dt>{t('orders.serviceCharge')}</dt><dd className="tabular">{formatMoney(service, lang)}</dd></div>
              {tipValue > 0 && <div className="flex justify-between text-muted-foreground"><dt>{t('orders.tip')}</dt><dd className="tabular">{formatMoney(tipValue, lang)}</dd></div>}
              <div className="flex justify-between text-sm font-semibold text-foreground"><dt>{t('common.total')}</dt><dd className="tabular">{formatMoney(due, lang)}</dd></div>
              {change > 0 && <div className="flex justify-between text-emerald-700 dark:text-emerald-300"><dt>{t('orders.change')}</dt><dd className="tabular">{formatMoney(change, lang)}</dd></div>}
            </dl>
            <DialogFooter><Button variant="outline" onClick={() => setPayOpen(false)}>{t('common.cancel')}</Button><Button onClick={pay} disabled={paid < due}>{t('orders.pay')}</Button></DialogFooter>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={!!done} onOpenChange={(o) => !o && setDone(null)}>
        <DialogContent className="max-w-sm text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"><Check className="h-6 w-6" /></div>
          <DialogHeader><DialogTitle className="text-center">{t('orders.done')}</DialogTitle></DialogHeader>
          {done && <div className="space-y-1 text-sm"><p className="text-2xl font-semibold tabular">{formatMoney(done.due, lang)}</p>{done.change > 0 && <p className="text-xs text-muted-foreground">{t('orders.change')}: {formatMoney(done.change, lang)}</p>}</div>}
          <Button onClick={() => setDone(null)}>{t('common.close')}</Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
