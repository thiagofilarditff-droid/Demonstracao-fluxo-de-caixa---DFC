import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseDfc } from '../lib/dfc/parse';
import { buildStatement } from '../lib/dfc/statement';
import { buildChecks, CHECK_TOLERANCE } from '../lib/dfc/check';

const parsed = () => parseDfc(new Uint8Array(readFileSync('tests/fixtures/BGU-DFC-Mes09.xls')));

describe('buildChecks — set/2026', () => {
  const p = parsed();
  const rows = buildChecks(p, buildStatement(p));
  test('todos os totais conferem', () => expect(rows.filter((r) => !r.ok).map((r) => r.label)).toEqual([]));
  test('há linhas para subtotais, atividades, geração, caixa e detalhes', () => {
    const labels = rows.map((r) => r.label);
    for (const l of ['Ingressos', 'Desembolsos', 'Geração Líquida (I + II + III)', 'Caixa Final (Inicial + Geração)', 'Outros Ingressos Operacionais', 'Pessoal e Demais Despesas'])
      expect(labels.some((x) => x.includes(l))).toBe(true);
    expect(labels.filter((x) => /Atividades (Operacionais|de Investimento|de Financiamento)/.test(x)).length).toBe(3);
  });
  test('diferença de 0,01 em ingressos operacionais é aceita', () => {
    const r = rows.find((x) => x.label.startsWith('Ingressos') && x.label.includes('Operacion'))!;
    expect(r.excelCur).toBeCloseTo(64891798.23, 2);
    expect(r.diagCur).toBeCloseTo(64891798.22, 2);
    expect(r.ok).toBe(true);
  });
  test('tolerância é 0,02', () => expect(CHECK_TOLERANCE).toBe(0.02));
});

describe('buildChecks — divergência', () => {
  test('item alterado sem ajustar o total é apontado', () => {
    const p = parsed();
    p.rows.find((r) => r.label === 'Receita de Serviços')!.cur += 5000;
    const rows = buildChecks(p, buildStatement(p));
    expect(rows.some((r) => !r.ok && r.label.includes('Ingressos'))).toBe(true);
  });
  test('detalhe de nível 3 alterado é apontado', () => {
    const p = parsed();
    p.rows.find((r) => r.label === 'Defesa Nacional')!.cur += 5000;
    const rows = buildChecks(p, buildStatement(p));
    expect(rows.some((r) => !r.ok && r.label.includes('Pessoal e Demais Despesas'))).toBe(true);
  });
});

test('jun/2026 também confere', () => {
  const p = parseDfc(new Uint8Array(readFileSync('tests/fixtures/BGU-DFC-Mes06.xls')));
  expect(buildChecks(p, buildStatement(p)).filter((r) => !r.ok).map((r) => r.label)).toEqual([]);
});
