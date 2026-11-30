import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { formatDateTime, formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { PageHeader } from '@/components/layout/page-header';
import type { Order } from '@/lib/types';

const statusVariant: Record<string, 'green' | 'blue' | 'slate' | 'red' | 'amber'> = {
  open: 'blue', served: 'amber', paid: 'green', cancelled: 'slate',
};

export default function Orders() {
  const { t, lang } = useI18n();
  const [tab, setTab] = useState<'open' | 'all'>('open');
  const [rows, setRows] = useState<Order[]>([]);
  useEffect(() => { api.get<Order[]>(`/orders?status=${tab}`).then(setRows); }, [tab]);

  return (
    <div>
      <PageHeader title={t('orders.title')} subtitle={t('orders.subtitle')} actions={
        <div className="flex rounded-md border border-border p-0.5">
          {(['open', 'all'] as const).map((k) => (
            <button key={k} onClick={() => setTab(k)} className={cn('rounded px-3 py-1 text-xs font-medium', tab === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>
              {k === 'open' ? t('orders.open') : t('orders.all')}
            </button>
          ))}
        </div>} />
      <Card className="overflow-hidden">
        <div className="overflow-x-auto">
          <Table>
            <THead><TR><TH>{t('orders.order')}</TH><TH>{t('common.table')}</TH><TH>{t('common.guests')}</TH><TH>{t('orders.waiter')}</TH><TH>{t('common.date')}</TH><TH className="text-end">{t('common.total')}</TH><TH>{t('common.status')}</TH></TR></THead>
            <TBody>
              {rows.map((o) => (
                <TR key={o.id}>
                  <TD className="font-medium"><Link to={`/orders/${o.id}`} className="hover:underline">{o.code}</Link></TD>
                  <TD>{o.table_name || '—'}</TD>
                  <TD>{o.guests}</TD>
                  <TD className="text-muted-foreground">{o.waiter || '—'}</TD>
                  <TD className="text-muted-foreground">{formatDateTime(o.opened_at, lang)}</TD>
                  <TD className="text-end tabular">{formatMoney(o.total || 0, lang)}</TD>
                  <TD><Badge variant={statusVariant[o.status] || 'slate'}>{t(`status.${o.status}` as 'status.open')}</Badge></TD>
                </TR>
              ))}
              {rows.length === 0 && <TR><TD colSpan={7} className="py-10 text-center text-xs text-muted-foreground">{t('orders.empty')}</TD></TR>}
            </TBody>
          </Table>
        </div>
      </Card>
    </div>
  );
}
