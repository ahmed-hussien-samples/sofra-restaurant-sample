import { describe, expect, it } from 'vitest';
import { applyConfigTheme } from './theme';

describe('applyConfigTheme', () => {
  it('writes light and dark palettes into one stylesheet so .dark can override :root', () => {
    applyConfigTheme();
    const css = document.getElementById('config-theme-dark')!.textContent || '';
    expect(css).toContain(':root {');
    expect(css.indexOf(':root')).toBeLessThan(css.indexOf('.dark'));
    expect(document.documentElement.style.getPropertyValue('--primary')).toBe('');
  });
});
