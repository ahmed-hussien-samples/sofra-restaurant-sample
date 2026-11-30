import { useMemo, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  BarChart3, ChefHat, ChevronDown, Info, LayoutDashboard, LogOut, Languages, Menu,
  Moon, Settings, Sun, Table2, ReceiptText, UtensilsCrossed,
} from 'lucide-react';
import { appConfig, type ModuleKey } from '@/config/app.config';
import { useAuth } from '@/lib/auth';
import { useI18n } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';
import { cn, initials } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';

type NavLabel = 'nav.dashboard' | 'nav.floor' | 'nav.orders' | 'nav.kitchen' | 'nav.menu' | 'nav.reports' | 'nav.settings';

const NAV: { key: ModuleKey; to: string; icon: typeof LayoutDashboard; label: NavLabel }[] = [
  { key: 'dashboard', to: '/', icon: LayoutDashboard, label: 'nav.dashboard' },
  { key: 'floor', to: '/floor', icon: Table2, label: 'nav.floor' },
  { key: 'orders', to: '/orders', icon: ReceiptText, label: 'nav.orders' },
  { key: 'kitchen', to: '/kitchen', icon: ChefHat, label: 'nav.kitchen' },
  { key: 'menu', to: '/menu', icon: UtensilsCrossed, label: 'nav.menu' },
  { key: 'reports', to: '/reports', icon: BarChart3, label: 'nav.reports' },
  { key: 'settings', to: '/settings', icon: Settings, label: 'nav.settings' },
];

export function useNavItems() {
  const { user } = useAuth();
  return useMemo(() => {
    const allowed = user ? appConfig.roleModules[user.role] || [] : [];
    return NAV.filter((item) => appConfig.modules[item.key] && allowed.includes(item.key));
  }, [user]);
}

function Brand({ compact = false }: { compact?: boolean }) {
  const { lang } = useI18n();
  const name = lang === 'ar' ? appConfig.brand.nameAr : appConfig.brand.name;
    return (
    <Link to="/" className="flex items-center gap-2.5">
      <img src={appConfig.brand.logoMark} alt="" className="h-9 w-9" />
      {!compact && (
        <span className="leading-tight">
          <span className="block text-sm font-semibold tracking-tight">{name}</span>
          <span className="block text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{lang === 'ar' ? 'إدارة المطعم' : 'Restaurant'}</span>
        </span>
      )}
    </Link>
  );
}

export function AppShell() {
  const { user, logout } = useAuth();
  const { t, lang, toggleLang } = useI18n();
  const { theme, toggle } = useTheme();
  const items = useNavItems();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();
  const mobileItems = items.slice(0, 4);
  const rest = items.slice(4);

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 start-0 z-40 hidden w-64 flex-col border-e border-border bg-card lg:flex">
        <div className="flex h-16 items-center px-5"><Brand /></div>
        <nav className="flex-1 space-y-0.5 px-3 py-2">
          {items.map((item) => (
            <NavLink
              key={item.key}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => cn('flex items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors',
                isActive ? 'bg-primary-soft text-accent-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground')}
            >
              <item.icon className="h-4 w-4" />
              {t(item.label)}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border p-3">
          <div className="flex items-center gap-2.5 rounded-md px-2 py-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary-soft text-xs font-semibold text-accent-foreground">{initials(user?.name || '')}</span>
            <span className="min-w-0 flex-1 leading-tight">
              <span className="block truncate text-xs font-medium">{user?.name}</span>
              <span className="block text-[11px] text-muted-foreground">{t(`role.${user?.role}` as 'role.admin')}</span>
            </span>
            <button onClick={logout} className="rounded p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground" aria-label={t('common.signOut')}>
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      <div className="lg:ps-64">
        <header className="sticky top-0 z-30 flex h-14 items-center gap-2 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6">
          <div className="lg:hidden"><Brand compact /></div>
          <p className="hidden text-xs text-muted-foreground lg:block">
            {new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date())}
          </p>
          <div className="ms-auto flex items-center gap-1">
            <Button variant="ghost" size="icon" onClick={toggleLang} aria-label={t('common.language')}><Languages className="h-4 w-4" /></Button>
            <Button variant="ghost" size="icon" onClick={toggle} aria-label={t('common.theme')}>
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </Button>
            <div className="lg:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="sm" className="gap-1.5 px-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary-soft text-[10px] font-semibold text-accent-foreground">{initials(user?.name || '')}</span>
                    <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuLabel>{user?.name}</DropdownMenuLabel>
                  <DropdownMenuItem onClick={toggleLang}>{t('common.language')}: {lang === 'en' ? 'العربية' : 'English'}</DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={logout}><LogOut className="h-3.5 w-3.5" /> {t('common.signOut')}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {appConfig.sampleData.enabled && (
          <div className="flex items-center gap-2 border-b border-amber-200/70 bg-amber-50 px-4 py-1.5 text-[11px] text-amber-900 dark:border-amber-900/40 dark:bg-amber-950/40 dark:text-amber-200 sm:px-6">
            <Info className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{t('sample.banner')}</span>
          </div>
        )}

        <main key={location.pathname} className="mx-auto w-full max-w-[1400px] px-4 pb-24 pt-5 sm:px-6 sm:pb-10 sm:pt-6 lg:px-8">
          <Outlet />
        </main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-card/95 backdrop-blur lg:hidden" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        {mobileItems.map((item) => (
          <NavLink key={item.key} to={item.to} end={item.to === '/'}
            className={({ isActive }) => cn('flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium', isActive ? 'text-primary' : 'text-muted-foreground')}>
            <item.icon className="h-5 w-5" />
            {t(item.label)}
          </NavLink>
        ))}
        {rest.length > 0 && (
          <button onClick={() => setMenuOpen(true)} className="flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium text-muted-foreground">
            <Menu className="h-5 w-5" />{t('nav.more')}
          </button>
        )}
      </nav>

      <Dialog open={menuOpen} onOpenChange={setMenuOpen}>
        <DialogContent className="bottom-4 top-auto max-w-sm translate-y-0 sm:bottom-auto sm:top-1/2 sm:-translate-y-1/2">
          <DialogHeader><DialogTitle>{t('nav.menu')}</DialogTitle></DialogHeader>
          <div className="grid gap-1">
            {items.map((item) => (
              <NavLink key={item.key} to={item.to} end={item.to === '/'} onClick={() => setMenuOpen(false)} className="flex items-center gap-2.5 rounded-md px-3 py-2.5 text-sm hover:bg-muted">
                <item.icon className="h-4 w-4 text-muted-foreground" />{t(item.label)}
              </NavLink>
            ))}
          </div>
          <div className="flex items-center justify-between border-t border-border pt-3 text-xs text-muted-foreground">
            <span>{user?.name}</span>
            <button onClick={logout} className="flex items-center gap-1.5 text-destructive"><LogOut className="h-3.5 w-3.5" /> {t('common.signOut')}</button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function EmptyState({ title, hint, action }: { title: string; hint?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border px-6 py-12 text-center">
      <p className="text-sm font-medium">{title}</p>
      {hint && <p className="max-w-sm text-xs text-muted-foreground">{hint}</p>}
      {action}
    </div>
  );
}

export { Brand };
