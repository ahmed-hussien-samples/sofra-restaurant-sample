import { useEffect, useState } from 'react';
import { Clock, UtensilsCrossed } from 'lucide-react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';
import type { ItemStatus, OrderItem } from '@/lib/types';

const columns: { key: ItemStatus; label: 'kitchen.pending' | 'kitchen.preparing' | 'kitchen.ready' }[] = [
  { key: 'pending', label: 'kitchen.pending' },
  { key: 'preparing', label: 'kitchen.preparing' },
  { key: 'ready', label: 'kitchen.ready' },
];

export default function Kitchen() {
  const { t } = useI18n();
  const [items, setItems] = useState<OrderItem[]>([]);
  const [station, setStation] = useState<'all' | 'kitchen' | 'bar'>('all');

  const load = () => api.get<OrderItem[]>('/kitchen').then(setItems);
  useEffect(() => { load(); const id = setInterval(load, 20000); return () => clearInterval(id); }, []);

  async function move(item: OrderItem, status: ItemStatus) {
    await api.patch(`/orders/${item.order_id}/items/${item.id}`, { status });
    load();
  }

  const shown = items.filter((i) => station === 'all' || i.station === station);

  return (
    <div>
      <PageHeader title={t('kitchen.title')} subtitle={t('kitchen.subtitle')} actions={
        <div className="flex rounded-md border border-border p-0.5">
          {(['all', 'kitchen', 'bar'] as const).map((s) => (
            <button key={s} onClick={() => setStation(s)} className={cn('rounded px-3 py-1 text-xs font-medium', station === s ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
              {s === 'all' ? t('common.all') : t(`kitchen.${s}` as 'kitchen.kitchen')}
            </button>
          ))}
        </div>} />
      <div className="grid gap-3 lg:grid-cols-3">
        {columns.map((col) => (
          <section key={col.key} className="space-y-2">
            <h2 className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <span>{t(col.label)}</span><span className="tabular">{shown.filter((i) => i.status === col.key).length}</span>
            </h2>
            {shown.filter((i) => i.status === col.key).map((item) => (
              <Card key={item.id} className="p-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{item.name} <span className="text-muted-foreground">× {item.qty}</span></p>
                    <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground"><UtensilsCrossed className="h-3 w-3" />{item.table_name || '—'} · {item.code}</p>
                  </div>
                  <Badge variant={item.station === 'bar' ? 'violet' : 'slate'}>{t(`kitchen.${item.station}` as 'kitchen.kitchen')}</Badge>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-[11px] text-muted-foreground"><Clock className="h-3 w-3" />{new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  {item.status === 'pending' && <Button size="sm" variant="outline" onClick={() => move(item, 'preparing')}>{t('kitchen.start')}</Button>}
                  {item.status === 'preparing' && <Button size="sm" onClick={() => move(item, 'ready')}>{t('kitchen.done')}</Button>}
                  {item.status === 'ready' && <Button size="sm" variant="outline" onClick={() => move(item, 'served')}>{t('kitchen.served')}</Button>}
                </div>
              </Card>
            ))}
            {shown.filter((i) => i.status === col.key).length === 0 && (
              <p className="rounded-lg border border-dashed border-border px-3 py-6 text-center text-[11px] text-muted-foreground">{t('kitchen.empty')}</p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}