import { describe, expect, it } from 'vitest';
import { ar, en } from './i18n';
import { formatMoney } from './format';

describe('translations', () => {
  it('has the same keys in English and Arabic', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
  });
  it('keeps the same placeholders in both languages', () => {
    for (const key of Object.keys(en) as (keyof typeof en)[]) {
      expect((ar[key].match(/\{\w+\}/g) || []).sort(), key).toEqual((en[key].match(/\{\w+\}/g) || []).sort());
    }
  });
  it('has no empty strings', () => {
    for (const [key, value] of Object.entries({ ...en, ...ar })) expect(value.trim(), key).not.toBe('');
  });
});

describe('formatMoney', () => {
  it('formats in the configured currency', () => {
    expect(formatMoney(1250, 'en')).toMatch(/1,250/);
  });
});
