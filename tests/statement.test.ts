import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseDfc } from '../lib/dfc/parse';
import { buildStatement } from '../lib/dfc/statement';
import { fmtMil } from '../lib/dfc/format';
import { DfcError, type Parsed } from '../lib/dfc/types';

const parsed = (): Parsed => parseDfc(new Uint8Array(readFileSync('tests/fixtures/BGU-DFC-Mes09.xls')));
const p = parsed();
const s = buildStatement(p);
const labels = (kind: string) => s.lines.filter((l) => l.kind === kind).map((l) => l.label);

describe('buildStatement — set/2026 contra o modelo', () => {
  test('grupos, numerais e subtotais na ordem do modelo', () => {
    expect(s.lines.filter((l) => l.kind === 'group').map((l) => [l.numeral, l.label])).toEqual([
      ['I', 'FLUXOS DE CAIXA DAS ATIVIDADES OPERACIONAIS'],
      ['II', 'FLUXOS DE CAIXA DAS ATIVIDADES DE INVESTIMENTO'],
      ['III', 'FLUXOS DE CAIXA DAS ATIVIDADES DE FINANCIAMENTO'],
    ]);
    expect(labels('sub')).toEqual(['Ingressos', 'Desembolsos', 'Ingressos de Investimento', 'Desembolsos de Investimento', 'Ingressos de Financiamento', 'Desembolsos de Financiamento']);
  });
  test('itens do grupo operacional', () => {
    expect(s.groups.op.in.items.map((i) => i.label)).toEqual([
      'Receita Tributária', 'Receita de Contribuições', 'Receita Patrimonial', 'Receita Agropecuária', 'Receita Industrial',
      'Receita de Serviços', 'Remuneração das Disponibilidades', 'Outras Receitas Derivadas e Originárias', 'Transferências Recebidas', 'Outros Ingressos Operacionais',
    ]);
    expect(s.groups.op.out.items.map((i) => i.label)).toEqual(['Pessoal e Demais Despesas', 'Juros e Encargos da Dívida', 'Transferências Concedidas', 'Outros Desembolsos Operacionais']);
  });
  test('linhas finais', () => {
    expect(s.lines.at(-3)).toMatchObject({ kind: 'net', label: 'GERAÇÃO LÍQUIDA DE CAIXA E EQUIVALENTES DE CAIXA' });
    expect(s.lines.at(-2)).toMatchObject({ kind: 'cashStart', label: 'Caixa e Equivalente de Caixa Inicial' });
    expect(s.lines.at(-1)).toMatchObject({ kind: 'cashEnd', label: 'Caixa e Equivalente de Caixa Final' });
  });
  test('níveis ≥ 3 ficam fora das linhas', () => expect(s.lines.some((l) => l.label === 'Defesa Nacional')).toBe(false));
  test('valores arredondados batem com o modelo', () => {
    expect(fmtMil(s.groups.op.total.cur)).toBe('989.334');
    expect(fmtMil(s.groups.op.in.total.cur)).toBe('64.891.798');
    expect(fmtMil(s.groups.op.out.total.cur)).toBe('(63.902.464)');
    expect(fmtMil(s.net.cur)).toBe('(1.478.646)');
    expect(fmtMil(s.cashEnd.prev)).toBe('16.918.400');
    expect(fmtMil(s.groups.inv.out.items[0].cur)).toBe('(1.518.642)');
  });
});

describe('buildStatement — robustez', () => {
  test('linha nova de nível 2 aparece sozinha', () => {
    const q = parsed();
    const i = q.rows.findIndex((r) => r.label === 'Receita Tributária');
    q.rows.splice(i + 1, 0, { label: 'Novo Ingresso', level: 2, cur: 10, prev: 5 });
    const t = buildStatement(q);
    expect(t.groups.op.in.items.some((x) => x.label === 'Novo Ingresso')).toBe(true);
    expect(t.lines.some((l) => l.label === 'Novo Ingresso')).toBe(true);
  });
  test('grupo ausente lança DfcError citando o grupo', () => {
    const q = parsed();
    q.rows = q.rows.filter((r) => !/ATIVIDADES DE FINANCIAMENTO/.test(r.label));
    expect(() => buildStatement(q)).toThrow(DfcError);
    expect(() => buildStatement(q)).toThrow(/financiamento/i);
  });
});
