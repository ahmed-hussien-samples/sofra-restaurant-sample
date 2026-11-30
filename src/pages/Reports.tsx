import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/layout/page-header';

interface Report {
  days: number;
  daily: { day: string; payments: number; total: number; tips: number }[];
  byStation: { name: string; total: number; qty: number }[];
  byMethod: { name: string; total: number }[];
  top: { name: string; qty: number; total: number }[];
}

function Bars({ rows, fmt }: { rows: { label: string; value: number; sub?: string }[]; fmt: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label} className="text-xs">
          <div className="flex justify-between gap-2"><span className="truncate">{r.label}{r.sub && <span className="text-muted-foreground"> · {r.sub}</span>}</span><span className="tabular text-muted-foreground">{fmt(r.value)}</span></div>
          <div className="mt-1 h-1.5 rounded-full bg-muted"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

export default function Reports() {
  const { t, lang } = useI18n();
  const [days, setDays] = useState(14);
  const [r, setR] = useState<Report | null>(null);
  useEffect(() => { api.get<Report>(`/reports?days=${days}`).then(setR); }, [days]);
  const fmt = (n: number) => formatMoney(n, lang);
  const max = Math.max(1, ...(r?.daily.map((d) => d.total) || [1]));
  const total = r?.daily.reduce((s, d) => s + d.total, 0) || 0;

  return (
    <div>
      <PageHeader title={t('rep.title')} subtitle={t('rep.subtitle')} actions={
        <div className="flex rounded-md border border-border p-0.5">
          {[7, 14, 30].map((d) => (
            <button key={d} onClick={() => setDays(d)} className={cn('rounded px-3 py-1 text-xs font-medium', days === d ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground')}>{d} {t('common.days')}</button>
          ))}
        </div>} />
      <Card>
        <CardHeader className="flex-row items-end justify-between"><CardTitle>{t('rep.daily')}</CardTitle><span className="text-lg font-semibold tabular">{fmt(total)}</span></CardHeader>
        <CardContent>
          <div className="flex h-44 items-end gap-1">
            {(r?.daily || []).map((d) => (
              <div key={d.day} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
                <div className="w-full rounded-t bg-primary/85" style={{ height: `${Math.max(6, (d.total / max) * 140)}px` }} title={fmt(d.total)} />
                <span className="text-[10px] tabular text-muted-foreground">{new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { day: 'numeric' }).format(new Date(d.day))}</span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card><CardHeader><CardTitle>{t('rep.byStation')}</CardTitle></CardHeader><CardContent><Bars fmt={fmt} rows={(r?.byStation || []).map((c) => ({ label: t(`kitchen.${c.name}` as 'kitchen.kitchen'), value: c.total }))} /></CardContent></Card>
        <Card><CardHeader><CardTitle>{t('rep.byMethod')}</CardTitle></CardHeader><CardContent><Bars fmt={fmt} rows={(r?.byMethod || []).map((c) => ({ label: t(`orders.${c.name}` as 'orders.cash'), value: c.total }))} /></CardContent></Card>
        <Card><CardHeader><CardTitle>{t('rep.top')}</CardTitle></CardHeader><CardContent><Bars fmt={fmt} rows={(r?.top || []).map((c) => ({ label: c.name, value: c.total, sub: `${c.qty} ${t('rep.units')}` }))} /></CardContent></Card>
      </div>
    </div>
  );
}
