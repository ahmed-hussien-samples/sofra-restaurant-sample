import { Link } from 'react-router-dom';
import { useI18n } from '@/lib/i18n';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="flex flex-col items-center gap-3 py-24 text-center">
      <p className="text-sm font-medium">{t('error.notFound')}</p>
      <Button asChild size="sm" variant="outline"><Link to="/">{t('error.backHome')}</Link></Button>
    </div>
  );
}
