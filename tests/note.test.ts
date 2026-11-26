import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { parseDfc } from '../lib/dfc/parse';
import { buildStatement } from '../lib/dfc/statement';
import { buildNote, defaultNoteSettings } from '../lib/dfc/note';
import { fmtMil, fmtPct } from '../lib/dfc/format';

const parsed = () => parseDfc(new Uint8Array(readFileSync('tests/fixtures/BGU-DFC-Mes09.xls')));
const note = (p = parsed(), set = defaultNoteSettings) => buildNote(p, buildStatement(p), set);
const sec = (n: ReturnType<typeof note>, k: string) => n.sections.find((s) => s.key === k)!.text;

describe('Tabela 34 — set/2026', () => {
  const n = note();
  test('linhas, AH e AH% batem com o modelo', () => {
    expect(n.table.map((r) => [r.label, fmtMil(r.ah), fmtPct(r.ahPct), r.strong])).toEqual([
      ['Atividades Operacionais', '(2.982.902)', '(75,09)', false],
      ['Atividades de Investimento', '(753.100)', '(58,80)', false],
      ['Atividades de Financiamento', '54.712', '11,19', false],
      ['Resultado Financeiro do Período', '(3.681.291)', '(167,13)', true],
    ]);
  });
  test('datas, legenda e títulos', () => {
    expect([n.dateCur, n.datePrev]).toEqual(['30/09/2026', '30/09/2025']);
    expect(n.caption).toBe('Tabela 34 – Geração Líquida de Caixa e Equivalentes de Caixa – Composição por Atividade');
    expect(n.heading).toBe('20. Geração Líquida de Caixa e Equivalente de Caixa');
    expect(n.sections.map((s) => s.heading)).toEqual(['20.1. Atividades Operacionais', '20.2. Atividades de Investimento', '20.3. Atividades de Financiamento', '20.4. Geração Líquida de Caixa e Equivalentes de Caixa']);
  });
  test('número da nota configurável', () => {
    const m = note(parsed(), { ...defaultNoteSettings, noteNo: '21', tableNo: '35' });
    expect(m.sections[0].heading).toBe('21.1. Atividades Operacionais');
    expect(m.caption.startsWith('Tabela 35')).toBe(true);
  });
  test('cabeçalho com unidade e trimestre', () => expect(n.header).toBe('Notas Explicativas às Demonstrações Contábeis – COMAER – 3º Trimestre de 2026 / Subcontabilidade – DIREF / SEFA'));
});

describe('textos — set/2026', () => {
  const n = note();
  test('abertura', () => {
    expect(n.intro).toContain('geração líquida de caixa negativa de R$ 1,48 bilhão');
    expect(n.intro.endsWith('conforme demonstrado a seguir:')).toBe(true);
  });
  test('20.1 operacionais', () => {
    const t = sec(n, 'op');
    for (const s of ['aumento de R$ 8,71 bilhões', '15,50%', 'R$ 8,63 bilhões em Outros Ingressos Operacionais', '22,40%', 'R$ 11,69 bilhões', 'Outros Desembolsos Operacionais', 'R$ 10,25 bilhões', 'Pessoal e Demais Despesas', 'R$ 1,34 bilhão', 'redução de 75,09%', 'R$ 3,97 bilhões, em 2025, para R$ 989,33 milhões, em 2026']) expect(t).toContain(s);
  });
  test('20.2 investimento', () => {
    const t = sec(n, 'inv');
    for (const s of ['redução', '34,47%', 'R$ 6,39 milhões', '57,47%', 'R$ 746,71 milhões', 'Aquisição de Ativo Não Circulante', 'R$ 543,94 milhões', 'Outros Desembolsos de Investimentos', 'R$ 201,15 milhões', 'R$ 2,03 bilhões', 'R$ 1,28 bilhão', '58,80%']) expect(t).toContain(s);
  });
  test('20.3 financiamento', () => {
    const t = sec(n, 'fin');
    for (const s of ['9,95%', 'R$ 26,62 milhões', '10,75%', 'R$ 81,33 milhões', 'Amortização / Refinanciamento da Dívida', '11,19%', 'R$ 54,71 milhões']) expect(t).toContain(s);
  });
  test('20.4 geração líquida', () => {
    const t = sec(n, 'net');
    for (const s of ['R$ 1,48 bilhão', 'R$ 2,20 bilhões', '167,13%', 'R$ 3,68 bilhões', 'R$ 753,10 milhões', 'R$ 54,71 milhões']) expect(t).toContain(s);
  });
});

describe('robustez', () => {
  test('ano anterior zerado: pct null e nenhum NaN/Infinity/undefined', () => {
    const p = parsed();
    for (const r of p.rows) if (/OPERACIONAIS|ATIVIDADES OPERACIONAIS/.test(r.label) && r.level <= 1) r.prev = 0;
    const n = note(p);
    expect(n.table[0].ahPct).toBeNull();
    const all = [n.intro, ...n.sections.map((s) => s.text)].join(' ');
    expect(all).not.toMatch(/NaN|Infinity|undefined/);
  });
  test('mês fora de trimestre no cabeçalho', () => {
    const p = parsed();
    p.meta.month = 5;
    expect(note(p).header).toContain('Maio de 2026');
  });
});
