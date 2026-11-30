/**
 * ONE FILE TO RE-SKIN THE PRODUCT.
 * Brand, palette, language, modules and role access all read from here.
 */
export type Language = 'en' | 'ar';
export type ModuleKey = 'dashboard' | 'floor' | 'orders' | 'kitchen' | 'menu' | 'reports' | 'settings';

export const appConfig = {
  brand: {
    name: 'Sofra',
    nameAr: 'سفرة',
    product: 'Restaurant',
    productAr: 'المطعم',
    tagline: 'Tables, orders and the kitchen on one screen',
    taglineAr: 'الطاولات والطلبات والمطبخ على شاشة واحدة',
    logoMark: import.meta.env.BASE_URL + 'logo-mark.svg',
    supportEmail: 'hello@sofra.example',
  },

  theme: {
    light: {
      primary: '152 44% 27%',
      primaryForeground: '0 0% 100%',
      primarySoft: '150 40% 94%',
      accent: '44 68% 92%',
      accentForeground: '152 44% 22%',
      background: '40 22% 98%',
      ring: '152 44% 27%',
    },
    dark: {
      primary: '150 46% 56%',
      primaryForeground: '150 40% 8%',
      primarySoft: '152 30% 16%',
      accent: '40 22% 18%',
      accentForeground: '150 46% 78%',
      background: '150 10% 6%',
      ring: '150 46% 56%',
    },
    radius: '0.75rem',
  },

  locale: {
    default: 'en' as Language,
    supported: ['en', 'ar'] as Language[],
    rtl: ['ar'] as Language[],
    direction: { en: 'ltr', ar: 'rtl' } as Record<Language, 'ltr' | 'rtl'>,
  },

  currency: { code: 'EGP', symbol: 'EGP', locale: 'en-EG' },

  modules: {
    dashboard: true,
    floor: true,
    orders: true,
    kitchen: true,
    menu: true,
    reports: true,
    settings: true,
  } as Record<ModuleKey, boolean>,

  roleModules: {
    admin: ['dashboard', 'floor', 'orders', 'kitchen', 'menu', 'reports', 'settings'],
    manager: ['dashboard', 'floor', 'orders', 'kitchen', 'menu', 'reports', 'settings'],
    waiter: ['floor', 'orders', 'kitchen'],
    kitchen: ['kitchen'],
  } as Record<string, ModuleKey[]>,

  sampleData: {
    enabled: true,
    text: 'Sample data: a demo restaurant with fictional tables, guests and bills. No real kitchen printer or card terminal is connected.',
    textAr: 'بيانات تجريبية: مطعم وهمي بطاولات وضيوف وفواتير خيالية. لا يوجد اتصال بطباعة مطبخ أو ماكينة دفع حقيقية.',
  },
};

export type AppConfig = typeof appConfig;
