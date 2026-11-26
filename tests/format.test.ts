import { describe, expect, test } from 'vitest';
import { fmtMil, fmtPct, fmtExtenso, variation } from '../lib/dfc/format';
import { periodLabels } from '../lib/dfc/period';
import type { Meta } from '../lib/dfc/types';

const meta = (year: number, month: number): Meta => ({ title: '', subtitle: '', orgSuperior: '', year, month, periodRaw: '', issued: '' });

describe('fmtMil', () => {
  test('arredonda e usa separador de milhar', () => {
    expect(fmtMil(989334.35)).toBe('989.334');
    expect(fmtMil(1234567.5)).toBe('1.234.568');
  });
  test('negativo entre parênteses', () => expect(fmtMil(-2033805.13)).toBe('(2.033.805)'));
  test('zero e quase zero viram traço', () => {
    expect(fmtMil(0)).toBe('-');
    expect(fmtMil(0.4)).toBe('-');
    expect(fmtMil(-0.4)).toBe('-');
  });
});

describe('fmtPct', () => {
  test('formata com vírgula e parênteses', () => {
    expect(fmtPct(-75.09)).toBe('(75,09)');
    expect(fmtPct(11.19)).toBe('11,19');
  });
  test('null vira n/d', () => expect(fmtPct(null)).toBe('n/d'));
});

describe('fmtExtenso', () => {
  test.each([
    [1478646, 'R$ 1,48 bilhão'],
    [8709627, 'R$ 8,71 bilhões'],
    [989334, 'R$ 989,33 milhões'],
    [1617, 'R$ 1,62 milhão'],
    [753100, 'R$ 753,10 milhões'],
    [-3681291, 'R$ 3,68 bilhões'],
    [500, 'R$ 500,00 mil'],
  ])('%d → %s', (v, out) => expect(fmtExtenso(v)).toBe(out));
});

describe('variation', () => {
  test('AH sobre valores não arredondados e % sobre |anterior|', () => {
    const v = variation(989334.35, 3972236.79);
    expect(v.ah).toBeCloseTo(-2982902.44, 2);
    expect(Math.round(v.pct! * 100) / 100).toBe(-75.09);
  });
  test('anterior zero → pct null (sem NaN/Infinity)', () => {
    expect(variation(5, 0).pct).toBeNull();
    expect(variation(0, 0).pct).toBeNull();
  });
});

describe('periodLabels', () => {
  test('setembro → 3º trimestre', () => {
    expect(periodLabels(meta(2026, 9))).toMatchObject({ dateCur: '30/09/2026', datePrev: '30/09/2025', periodText: '3º Trimestre de 2026', yearCur: 2026, yearPrev: 2025 });
  });
  test('junho → 2º trimestre', () => expect(periodLabels(meta(2026, 6)).periodText).toBe('2º Trimestre de 2026'));
  test('mês fora de trimestre → mês por extenso', () => expect(periodLabels(meta(2026, 5)).periodText).toBe('Maio de 2026'));
  test('ano bissexto', () => expect(periodLabels(meta(2028, 2)).dateCur).toBe('29/02/2028'));
});
