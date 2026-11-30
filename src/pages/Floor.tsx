import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Users } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/layout/page-header';
import { useToast } from '@/components/ui/toast';
import type { TableRow } from '@/lib/types';

export default function Floor() {
  const { t, lang } = useI18n();
  const { user } = useAuth();
  const { push } = useToast();
  const navigate = useNavigate();
  const canEdit = user?.role === 'admin' || user?.role === 'manager';
  const [tables, setTables] = useState<TableRow[]>([]);
  const [picked, setPicked] = useState<TableRow | null>(null);
  const [guests, setGuests] = useState('2');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({ name: '', seats: '2', zone: 'Main' });

  const load = () => api.get<TableRow[]>('/tables').then(setTables);
  useEffect(() => { load(); }, []);

  async function startOrder() {
    if (!picked) return;
    try {
      const order = await api.post<{ id: number }>('/orders', { table_id: picked.id, guests: Number(guests) || 2 });
      setPicked(null); load(); navigate(`/orders/${order.id}`);
    } catch (e) { push((e as Error).message, 'error'); }
  }
  async function addTable(e: React.FormEvent) {
    e.preventDefault();
    try {
      await api.post('/tables', { name: form.name, seats: Number(form.seats) || 2, zone: form.zone || 'Main' });
      setAddOpen(false); setForm({ name: '', seats: '2', zone: 'Main' }); load();
    } catch (err) { push((err as Error).message, 'error'); }
  }

  const zones = [...new Set(tables.map((x) => x.zone))];
  const seated = tables.filter((x) => x.status === 'seated').length;

  return (
    <div>
      <PageHeader title={t('floor.title')} subtitle={`${t('floor.subtitle')} · ${seated}/${tables.length}`}
        actions={canEdit && <Button size="sm" variant="outline" onClick={() => setAddOpen(true)}><Plus className="h-4 w-4" />{t('floor.addTable')}</Button>} />
      <div className="space-y-5">
        {zones.map((zone) => (
          <section key={zone}>
            <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{zone}</h2>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
              {tables.filter((x) => x.zone === zone).map((table) => {
                const busy = table.status === 'seated';
                return (
                  <button key={table.id}
                    onClick={() => (table.order_id ? navigate(`/orders/${table.order_id}`) : setPicked(table))}
                    className={cn('flex min-w-0 flex-col rounded-lg border p-3 text-start transition-colors',
                      busy ? 'border-primary/50 bg-primary-soft' : 'border-border bg-card hover:border-primary/40 hover:bg-muted/50')}>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-base font-semibold">{table.name}</span>
                      <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-medium',
                        busy ? 'bg-primary text-primary-foreground' : table.status === 'reserved' ? 'bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200' : 'bg-muted text-muted-foreground')}>
                        {busy ? t('floor.seated') : table.status === 'reserved' ? t('floor.reserved') : t('floor.free')}
                      </span>
                    </div>
                    <span className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground"><Users className="h-3 w-3" />{table.guests || table.seats}</span>
                    {busy ? (
                      <span className="mt-2 text-sm font-semibold tabular">{formatMoney(table.total || 0, lang)}<span className="block text-[10px] font-normal text-muted-foreground">{table.order_code}</span></span>
                    ) : (
                      <span className="mt-2 text-[11px] text-muted-foreground">{t('floor.startOrder')}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <Dialog open={!!picked} onOpenChange={(o) => !o && setPicked(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{picked?.name} · {t('floor.startOrder')}</DialogTitle></DialogHeader>
          <div className="space-y-1.5"><Label>{t('orders.guests')}</Label><Input type="number" min="1" value={guests} onChange={(e) => setGuests(e.target.value)} /></div>
          <DialogFooter><Button variant="outline" onClick={() => setPicked(null)}>{t('common.cancel')}</Button><Button onClick={startOrder}>{t('floor.startOrder')}</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{t('floor.addTable')}</DialogTitle></DialogHeader>
          <form onSubmit={addTable} className="space-y-3">
            <div className="space-y-1.5"><Label>{t('floor.tableName')}</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>{t('common.guests')}</Label><Input type="number" min="1" value={form.seats} onChange={(e) => setForm({ ...form, seats: e.target.value })} /></div>
              <div className="space-y-1.5"><Label>{t('floor.zone')}</Label><Input value={form.zone} onChange={(e) => setForm({ ...form, zone: e.target.value })} /></div>
            </div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setAddOpen(false)}>{t('common.cancel')}</Button><Button type="submit">{t('common.save')}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
