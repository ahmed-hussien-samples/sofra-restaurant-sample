import { useEffect, useState } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { useI18n } from '@/lib/i18n';
import { formatMoney } from '@/lib/format';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Table, TBody, TD, TR } from '@/components/ui/table';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { PageHeader } from '@/components/layout/page-header';
import { useToast } from '@/components/ui/toast';
import type { MenuCategory, MenuItem } from '@/lib/types';

const blank = { name: '', name_ar: '', price: '', category_id: 0, station: 'kitchen', prep_minutes: '10', available: true };

export default function MenuPage() {
  const { t, lang } = useI18n();
  const { push } = useToast();
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [items, setItems] = useState<MenuItem[]>([]);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [form, setForm] = useState(blank);
  const [catOpen, setCatOpen] = useState(false);
  const [catForm, setCatForm] = useState({ name: '', name_ar: '', station: 'kitchen' });

  const load = () => api.get<{ categories: MenuCategory[]; items: MenuItem[] }>('/menu').then((r) => { setCategories(r.categories); setItems(r.items); });
  useEffect(() => { load(); }, []);

  function openNew() { setEditing(null); setForm({ ...blank, category_id: categories[0]?.id || 0 }); setOpen(true); }
  function openEdit(item: MenuItem) {
    setEditing(item);
    setForm({ name: item.name, name_ar: item.name_ar, price: String(item.price), category_id: item.category_id || 0, station: item.station, prep_minutes: String(item.prep_minutes), available: !!item.available });
    setOpen(true);
  }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    const body = { name: form.name, name_ar: form.name_ar, price: Number(form.price) || 0, category_id: form.category_id || null, station: form.station, prep_minutes: Number(form.prep_minutes) || 0, available: form.available };
    try {
      if (editing) await api.patch(`/menu/items/${editing.id}`, body); else await api.post('/menu/items', body);
      push(t('common.saved')); setOpen(false); load();
    } catch (err) { push((err as Error).message, 'error'); }
  }
  async function toggle(item: MenuItem) {
    await api.patch(`/menu/items/${item.id}`, { available: !item.available }); load();
  }
  async function remove(item: MenuItem) {
    if (!window.confirm(t('menu.deleteConfirm'))) return;
    await api.del(`/menu/items/${item.id}`); load();
  }
  async function addCategory(e: React.FormEvent) {
    e.preventDefault();
    try { await api.post('/menu/categories', catForm); setCatOpen(false); setCatForm({ name: '', name_ar: '', station: 'kitchen' }); load(); }
    catch (err) { push((err as Error).message, 'error'); }
  }

  return (
    <div>
      <PageHeader title={t('menu.title')} subtitle={t('menu.subtitle')} actions={<>
        <Button size="sm" variant="outline" onClick={() => setCatOpen(true)}><Plus className="h-4 w-4" />{t('menu.newCategory')}</Button>
        <Button size="sm" onClick={openNew}><Plus className="h-4 w-4" />{t('menu.new')}</Button></>} />

      {categories.map((cat) => (
        <section key={cat.id} className="mb-4">
          <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {lang === 'ar' ? cat.name_ar : cat.name}
            <Badge variant={cat.station === 'bar' ? 'violet' : 'slate'}>{t(`kitchen.${cat.station}` as 'kitchen.kitchen')}</Badge>
          </h2>
          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <Table>
                <TBody>
                  {items.filter((i) => i.category_id === cat.id).map((item) => (
                    <TR key={item.id}>
                      <TD className={cn('font-medium', !item.available && 'text-muted-foreground line-through')}>{lang === 'ar' ? item.name_ar : item.name}</TD>
                      <TD className="text-end tabular">{formatMoney(item.price, lang)}</TD>
                      <TD className="w-24 text-muted-foreground">{t('kitchen.minutes', { n: item.prep_minutes })}</TD>
                      <TD className="w-28"><button onClick={() => toggle(item)} className="text-[11px] font-medium text-primary hover:underline">{item.available ? t('menu.available') : t('menu.unavailable')}</button></TD>
                      <TD className="text-end"><Button variant="ghost" size="icon" onClick={() => openEdit(item)} aria-label={t('common.edit')}><Pencil className="h-3.5 w-3.5" /></Button><Button variant="ghost" size="icon" onClick={() => remove(item)} aria-label={t('common.delete')}><Trash2 className="h-3.5 w-3.5" /></Button></TD>
                    </TR>
                  ))}
                </TBody>
              </Table>
            </div>
          </Card>
        </section>
      ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{editing ? t('menu.edit') : t('menu.new')}</DialogTitle></DialogHeader>
          <form onSubmit={save} className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>{t('menu.nameEn')}</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>{t('menu.nameAr')}</Label><Input required dir="rtl" value={form.name_ar} onChange={(e) => setForm({ ...form, name_ar: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>{t('common.price')}</Label><Input type="number" min="0" step="0.5" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>{t('menu.category')}</Label>
              <Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}>{categories.map((c) => <option key={c.id} value={c.id}>{lang === 'ar' ? c.name_ar : c.name}</option>)}</Select></div>
            <div className="space-y-1.5"><Label>{t('menu.station')}</Label>
              <Select value={form.station} onChange={(e) => setForm({ ...form, station: e.target.value })}><option value="kitchen">{t('kitchen.kitchen')}</option><option value="bar">{t('kitchen.bar')}</option></Select></div>
            <div className="space-y-1.5"><Label>{t('menu.prep')}</Label><Input type="number" min="0" value={form.prep_minutes} onChange={(e) => setForm({ ...form, prep_minutes: e.target.value })} /></div>
            <label className="flex items-center gap-2 text-xs text-muted-foreground sm:col-span-2"><input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} />{t('menu.available')}</label>
            <DialogFooter className="sm:col-span-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>{t('common.cancel')}</Button><Button type="submit">{t('common.save')}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={catOpen} onOpenChange={setCatOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>{t('menu.newCategory')}</DialogTitle></DialogHeader>
          <form onSubmit={addCategory} className="space-y-3">
            <div className="space-y-1.5"><Label>{t('menu.nameEn')}</Label><Input required value={catForm.name} onChange={(e) => setCatForm({ ...catForm, name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>{t('menu.nameAr')}</Label><Input required dir="rtl" value={catForm.name_ar} onChange={(e) => setCatForm({ ...catForm, name_ar: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>{t('menu.station')}</Label>
              <Select value={catForm.station} onChange={(e) => setCatForm({ ...catForm, station: e.target.value })}><option value="kitchen">{t('kitchen.kitchen')}</option><option value="bar">{t('kitchen.bar')}</option></Select></div>
            <DialogFooter><Button type="button" variant="outline" onClick={() => setCatOpen(false)}>{t('common.cancel')}</Button><Button type="submit">{t('common.save')}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
