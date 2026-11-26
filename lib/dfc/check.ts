import { fmtMil } from './format';
import type { GroupKey, Statement, SubModel } from './statement';
import type { Parsed } from './types';

export const CHECK_TOLERANCE = 0.02;

export type CheckRow = {
  label: string;
  excelCur: number;
  diagCur: number;
  excelPrev: number;
  diagPrev: number;
  ok: boolean;
  displayDiff: boolean;
};

const GROUP_LABEL: Record<GroupKey, string> = { op: 'Atividades Operacionais', inv: 'Atividades de Investimento', fin: 'Atividades de Financiamento' };

const sumItems = (s: SubModel, k: 'cur' | 'prev') => s.items.reduce((a, i) => a + i[k], 0);

function row(label: string, excelCur: number, diagCur: number, excelPrev: number, diagPrev: number): CheckRow {
  const ok = Math.abs(excelCur - diagCur) <= CHECK_TOLERANCE && Math.abs(excelPrev - diagPrev) <= CHECK_TOLERANCE;
  const displayDiff = ok && (fmtMil(excelCur) !== fmtMil(diagCur) || fmtMil(excelPrev) !== fmtMil(diagPrev));
  return { label, excelCur, diagCur, excelPrev, diagPrev, ok, displayDiff };
}

export function buildChecks(p: Parsed, s: Statement): CheckRow[] {
  const out: CheckRow[] = [];
  const diag = { cur: 0, prev: 0 };
  for (const k of ['op', 'inv', 'fin'] as const) {
    const g = s.groups[k];
    const names = { in: k === 'op' ? `${g.in.label} Operacionais` : g.in.label, out: k === 'op' ? `${g.out.label} Operacionais` : g.out.label };
    out.push(row(names.in, g.in.total.cur, sumItems(g.in, 'cur'), g.in.total.prev, sumItems(g.in, 'prev')));
    out.push(row(names.out, g.out.total.cur, sumItems(g.out, 'cur'), g.out.total.prev, sumItems(g.out, 'prev')));
    const dCur = sumItems(g.in, 'cur') + sumItems(g.out, 'cur');
    const dPrev = sumItems(g.in, 'prev') + sumItems(g.out, 'prev');
    out.push(row(`${GROUP_LABEL[k]} (${g.numeral})`, g.total.cur, dCur, g.total.prev, dPrev));
    diag.cur += dCur;
    diag.prev += dPrev;
  }
  out.push(row('Geração Líquida (I + II + III)', s.net.cur, diag.cur, s.net.prev, diag.prev));
  out.push(row('Caixa Final (Inicial + Geração)', s.cashEnd.cur, s.cashStart.cur + diag.cur, s.cashEnd.prev, s.cashStart.prev + diag.prev));

  for (let i = 0; i < p.rows.length; i++) {
    const r = p.rows[i];
    if (r.level !== 2) continue;
    let sc = 0, sp = 0, kids = 0;
    for (let j = i + 1; j < p.rows.length && p.rows[j].level >= 3; j++) {
      if (p.rows[j].level === 3) { sc += p.rows[j].cur; sp += p.rows[j].prev; kids++; }
    }
    if (kids > 0) out.push(row(`${r.label} (detalhe)`, r.cur, sc, r.prev, sp));
  }
  return out;
}
