import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/app-shell';
import { useAuth } from '@/lib/auth';
import { appConfig, type ModuleKey } from '@/config/app.config';
import { useI18n } from '@/lib/i18n';
import Login from '@/pages/Login';
import Dashboard from '@/pages/Dashboard';
import Floor from '@/pages/Floor';
import Orders from '@/pages/Orders';
import OrderDetail from '@/pages/OrderDetail';
import Kitchen from '@/pages/Kitchen';
import MenuPage from '@/pages/MenuPage';
import Reports from '@/pages/Reports';
import SettingsPage from '@/pages/Settings';
import NotFound from '@/pages/NotFound';

function Guard({ module, children }: { module: ModuleKey; children: React.ReactNode }) {
  const { user } = useAuth();
  const { t } = useI18n();
  if (!appConfig.modules[module]) return <Navigate to="/" replace />;
  const allowed = user ? appConfig.roleModules[user.role]?.includes(module) : false;
  if (!allowed) return <div className="py-16 text-center text-sm text-muted-foreground">{t('error.forbidden')}</div>;
  return <>{children}</>;
}

export function App() {
  const { user, loading } = useAuth();
  const { t } = useI18n();

  if (loading) return <div className="flex min-h-screen items-center justify-center bg-background text-sm text-muted-foreground">{t('common.loading')}</div>;

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <Routes>
      <Route path="/login" element={<Navigate to="/" replace />} />
      <Route element={<AppShell />}>
        <Route index element={
          user.role === 'kitchen' ? <Navigate to="/kitchen" replace />
            : user.role === 'waiter' ? <Navigate to="/floor" replace />
            : <Guard module="dashboard"><Dashboard /></Guard>
        } />
        <Route path="floor" element={<Guard module="floor"><Floor /></Guard>} />
        <Route path="orders" element={<Guard module="orders"><Orders /></Guard>} />
        <Route path="orders/:id" element={<Guard module="orders"><OrderDetail /></Guard>} />
        <Route path="kitchen" element={<Guard module="kitchen"><Kitchen /></Guard>} />
        <Route path="menu" element={<Guard module="menu"><MenuPage /></Guard>} />
        <Route path="reports" element={<Guard module="reports"><Reports /></Guard>} />
        <Route path="settings" element={<Guard module="settings"><SettingsPage /></Guard>} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
