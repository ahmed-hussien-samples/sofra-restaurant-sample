import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { appConfig } from '@/config/app.config';

type Theme = 'light' | 'dark';
const ThemeContext = createContext<{ theme: Theme; setTheme: (t: Theme) => void; toggle: () => void } | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>(() => {
    const stored = localStorage.getItem('sofra.theme') as Theme | null;
    if (stored === 'light' || stored === 'dark') return stored;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    localStorage.setItem('sofra.theme', theme);
  }, [theme]);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggle: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')) }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used inside ThemeProvider');
  return ctx;
}

/** Applies the palette from app.config.ts as CSS variables (light + dark). */
export function applyConfigTheme() {
  const light = appConfig.theme.light;
  const dark = appConfig.theme.dark;
  let style = document.getElementById('config-theme-dark') as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = 'config-theme-dark';
    document.head.appendChild(style);
  }
  style.textContent = `:root { ${Object.entries(light).map(([k, v]) => `--${kebab(k)}: ${v};`).join(' ')} --radius: ${appConfig.theme.radius}; }\n.dark { ${Object.entries(dark).map(([k, v]) => `--${kebab(k)}: ${v};`).join(' ')} }`;
}

function kebab(value: string) {
  return value.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
}
