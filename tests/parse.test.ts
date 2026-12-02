import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import * as XLSX from 'xlsx';
import { parseDfc, normalize, monthFromPeriod } from '../lib/dfc/parse';
import { DfcError } from '../lib/dfc/types';

const load = (n: string) => new Uint8Array(readFileSync(`tests/fixtures/${n}`));
const xlsx = (aoa: unknown[][]) => {
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(aoa), 'S');
  return new Uint8Array(XLSX.write(wb, { type: 'array', bookType: 'xlsx' }));
};

describe('parseDfc — set/2026', () => {
  const p = parseDfc(load('BGU-DFC-Mes09.xls'));
  test('metadados', () => {
    expect(p.meta.year).toBe(2026);
    expect(p.meta.month).toBe(9);
    expect(p.meta.periodRaw).toBe('SET (FECHADO)');
    expect(p.meta.subtitle).toContain('COMANDO DA AERONAUTICA');
  });
  test('primeira linha de dados', () => {
    expect(p.rows[0]).toMatchObject({ label: 'FLUXOS DE CAIXA DAS ATIVIDADES OPERACIONAIS', level: 0 });
    expect(p.rows[0].cur).toBeCloseTo(989334.35, 2);
    expect(p.rows[0].prev).toBeCloseTo(3972236.79, 2);
  });
  test('níveis por indentação e rótulo sem espaços nas pontas', () => {
    expect(p.rows.find((r) => r.label === 'Pessoal e Demais Despesas')!.level).toBe(2);
    expect(p.rows.find((r) => r.label === 'Defesa Nacional')!.level).toBe(3);
    expect(p.rows.every((r) => r.label === r.label.trim())).toBe(true);
  });
  test('traço vira zero', () => expect(p.rows.find((r) => r.label === 'Receita Tributária')).toMatchObject({ cur: 0, prev: 0 }));
});

describe('parseDfc — jun/2026 (2 planilhas, linhas deslocadas)', () => {
  const p = parseDfc(load('BGU-DFC-Mes06.xls'));
  test('mês e primeira linha', () => {
    expect(p.meta.month).toBe(6);
    expect(p.rows[0].label).toBe('FLUXOS DE CAIXA DAS ATIVIDADES OPERACIONAIS');
    expect(p.rows[0].cur).toBeCloseTo(2331692.81, 2);
  });
  test('célula vazia vira 0', () => {
    const vc = p.rows.filter((r) => r.label === 'Variação Cambial');
    expect(vc.length).toBeGreaterThan(0);
    expect(vc.some((r) => r.cur === 0 && r.prev !== 0)).toBe(true);
  });
});

describe('parseDfc — erros', () => {
  test('bytes inválidos', () => expect(() => parseDfc(new Uint8Array([1, 2, 3]))).toThrow(DfcError));
  test('sem linha de anos', () => {
    const f = xlsx([['', 'TITULO', 'x'], ['', 'EXERCÍCIO', '2026'], ['', 'PERÍODO', 'JUN (FECHADO)']]);
    expect(() => parseDfc(f)).toThrow(/anos/);
  });
  test('sem PERÍODO', () => {
    const f = xlsx([['', 'TITULO', 'x'], ['', 'EXERCÍCIO', '2026'], ['', ' ', '2026', '2025'], ['', 'FLUXOS', 1, 2]]);
    expect(() => parseDfc(f)).toThrow(/PERÍODO/);
  });
  test('valor de texto inesperado', () => {
    const f = xlsx([['', 'TITULO', 'x'], ['', 'EXERCÍCIO', '2026'], ['', 'PERÍODO', 'JUN (FECHADO)'], ['', ' ', '2026', '2025'], ['', 'FLUXOS', 'abc', 2]]);
    expect(() => parseDfc(f)).toThrow(DfcError);
  });
});

test('normalize remove acento, caixa e espaços', () => expect(normalize('  GERAÇÃO   Líquida ')).toBe('geracao liquida'));

describe('monthFromPeriod', () => {
  test('mês abreviado', () => expect(monthFromPeriod('SET (FECHADO)')).toBe(9));
  test('trimestre vira o último mês', () => {
    expect(monthFromPeriod('3º TRIMESTRE (FECHADO)')).toBe(9);
    expect(monthFromPeriod('1º TRIMESTRE')).toBe(3);
    expect(monthFromPeriod('4º Trimestre (fechado)')).toBe(12);
  });
  test('semestre', () => expect(monthFromPeriod('1º SEMESTRE')).toBe(6));
  test('desconhecido', () => expect(monthFromPeriod('XYZ')).toBe(0));
});
