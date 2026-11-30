import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChefHat, ReceiptText, Table2, Users, Wallet } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { formatMoney, formatTime } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';

interface Dash {
  today: { revenue: number; orders: number; tips: number; guests: number };
  openOrders: number; tables: { seated: number; total: number }; kitchenQueue: number;
  topItems: { name: string; qty: number; revenue: number }[];
  recentOrders: { id: number; code: string; status: string; guests: number; opened_at: string; table_name: string | null; waiter: string | null; total: number }[];
  revenueByDay: { day: string; total: number }[];
}

export default function Dashboard() {
  const { user } = useAuth();
  const { t, lang } = useI18n();
  const [d, setD] = useState<Dash | null>(null);
  useEffect(() => { api.get<Dash>('/dashboard').then(setD).catch(() => setD(null)); }, []);

  const stats = d ? [
    { label: t('dash.revenue'), value: formatMoney(d.today.revenue, lang), icon: Wallet, hint: `${t('dash.tips')}: ${formatMoney(d.today.tips, lang)}` },
    { label: t('dash.openOrders'), value: String(d.openOrders), icon: ReceiptText, hint: `${t('dash.bills')}: ${d.today.orders}` },
    { label: t('dash.seated'), value: `${d.tables.seated}/${d.tables.total}`, icon: Table2, hint: `${t('dash.guests')}: ${d.today.guests}` },
    { label: t('dash.kitchenQueue'), value: String(d.kitchenQueue), icon: ChefHat, hint: t('kitchen.subtitle') },
  ] : [];
  const max = Math.max(1, ...(d?.revenueByDay.map((x) => x.total) || [1]));
  const topMax = Math.max(1, ...(d?.topItems.map((x) => x.revenue) || [1]));

  return (
    <div>
      <PageHeader title={t('dash.greeting', { name: user?.name?.split(' ')[0] || '' })} subtitle={t('dash.subtitle')}
        actions={<Button size="sm" asChild><Link to="/floor"><Table2 className="h-4 w-4" />{t('dash.newOrder')}</Link></Button>} />
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="min-w-0 overflow-hidden p-4 sm:p-5">
            <div className="flex items-start justify-between">
              <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary-soft text-accent-foreground"><s.icon className="h-4 w-4" /></span>
            </div>
            <p className="mt-3 break-words text-xl font-semibold tabular tracking-tight sm:text-2xl">{s.value}</p>
            <p className="mt-0.5 truncate text-[11px] text-muted-foreground">{s.hint}</p>
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>{t('dash.last14')}</CardTitle></CardHeader>
          <CardContent>
            <div className="flex h-40 items-end gap-1.5">
              {(d?.revenueByDay || []).map((x) => (
                <div key={x.day} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                  <div className="w-full rounded-t bg-primary/85" style={{ height: `${Math.max(6, (x.total / max) * 120)}px` }} title={formatMoney(x.total, lang)} />
                  <span className="text-[10px] tabular text-muted-foreground">{new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric' }).format(new Date(x.day))}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>{t('dash.topItems')}</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(d?.topItems || []).map((p) => (
              <div key={p.name} className="text-xs">
                <div className="flex justify-between gap-2"><span className="truncate">{p.name}</span><span className="tabular text-muted-foreground">{formatMoney(p.revenue, lang)}</span></div>
                <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(p.revenue / topMax) * 100}%` }} /></div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <Card className="mt-4 overflow-hidden">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>{t('dash.recent')}</CardTitle>
          <Button variant="ghost" size="sm" asChild className="text-xs"><Link to="/orders">{t('common.viewAll')} <ArrowRight className="h-3.5 w-3.5 rtl:rotate-180" /></Link></Button>
        </CardHeader>
        <CardContent className="p-0">
          <ul className="divide-y divide-border">
            {(d?.recentOrders || []).map((o) => (
              <li key={o.id}>
                <Link to={`/orders/${o.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50 sm:px-5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-primary-soft text-accent-foreground"><Users className="h-4 w-4" /></span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{o.code} <span className="font-normal text-muted-foreground">· {o.table_name || '—'}</span></p>
                    <p className="truncate text-[11px] text-muted-foreground">{o.guests} {t('common.guests')} · {o.waiter} · {formatTime(o.opened_at, lang)}</p>
                  </div>
                  <span className="text-sm font-semibold tabular">{formatMoney(o.total, lang)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
