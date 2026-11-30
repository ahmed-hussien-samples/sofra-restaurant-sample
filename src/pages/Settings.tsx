import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PageHeader } from '@/components/layout/page-header';
import { useToast } from '@/components/ui/toast';

export default function Settings() {
  const { t } = useI18n();
  const { push } = useToast();
  const [v, setV] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => { api.get<Record<string, string>>('/settings').then(setV); }, []);
  const f = (k: string) => ({ value: v[k] || '', onChange: (e: React.ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value }) });

  async function save(e: React.FormEvent) {
    e.preventDefault(); setSaving(true);
    try { setV(await api.put<Record<string, string>>('/settings', v)); push(t('set.saved')); }
    catch { push(t('error.generic'), 'error'); }
    finally { setSaving(false); }
  }

  return (
    <div className="max-w-3xl">
      <PageHeader title={t('set.title')} subtitle={t('set.subtitle')} />
      <Card>
        <CardHeader><CardTitle>{t('set.name')}</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>{t('set.name')}</Label><Input {...f('restaurant_name')} /></div>
            <div className="space-y-1.5"><Label>{t('set.nameAr')}</Label><Input dir="rtl" {...f('restaurant_name_ar')} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label>{t('set.address')}</Label><Input {...f('address')} /></div>
            <div className="space-y-1.5"><Label>{t('set.phone')}</Label><Input dir="ltr" {...f('phone')} /></div>
            <div className="space-y-1.5"><Label>{t('set.service')}</Label><Input type="number" min="0" step="0.5" {...f('service_charge')} /></div>
            <div className="space-y-1.5 sm:col-span-2"><Label>{t('set.footer')}</Label><Input {...f('receipt_footer')} /></div>
            <div className="sm:col-span-2"><Button type="submit" size="sm" disabled={saving}><Save className="h-4 w-4" />{t('common.save')}</Button></div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
