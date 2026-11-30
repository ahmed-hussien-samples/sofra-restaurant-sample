import { appConfig } from '@/config/app.config';
import type { Language } from '@/config/app.config';

export function formatMoney(value: number, lang: Language = 'en') {
  const locale = lang === 'ar' ? 'ar-EG-u-nu-latn' : appConfig.currency.locale;
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: appConfig.currency.code,
    minimumFractionDigits: Number.isInteger(value || 0) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value || 0);
}

export function formatDate(value: string, lang: Language = 'en', opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '';
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', opts).format(new Date(value));
}

export function formatTime(value: string, lang: Language = 'en') {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour: 'numeric', minute: '2-digit', hour12: lang === 'en' }).format(new Date(value));
}

export function formatDateTime(value: string, lang: Language = 'en') {
  return `${formatDate(value, lang)} · ${formatTime(value, lang)}`;
}

export function toLocalInput(value: string) {
  return value.slice(0, 16);
}

export function dayName(value: string, lang: Language = 'en') {
  return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'short' }).format(new Date(value));
}
