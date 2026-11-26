import { fmtExtenso, fmtPct, variation } from './format';
import { periodLabels } from './period';
import type { GroupKey, GroupModel, Statement, SubModel } from './statement';
import type { Parsed } from './types';

export type NoteSettings = { unit: string; noteNo: string; tableNo: string; headerLine: string };
export type Table34Row = { label: string; cur: number; prev: number; ah: number; ahPct: number | null; strong: boolean };
export type NoteSection = { key: 'op' | 'inv' | 'fin' | 'net'; heading: string; text: string };
export type NoteDraft = {
  heading: string;
  intro: string;
  caption: string;
  dateCur: string;
  datePrev: string;
  table: Table34Row[];
  sections: NoteSection[];
  header: string;
};

export const defaultNoteSettings: NoteSettings = { unit: 'COMAER', noteNo: '20', tableNo: '34', headerLine: '' };

const NAMES: Record<GroupKey, { table: string; act: string; inn: string; out: string }> = {
  op: { table: 'Atividades Operacionais', act: 'atividades operacionais', inn: 'Ingressos Operacionais', out: 'Desembolsos Operacionais' },
  inv: { table: 'Atividades de Investimento', act: 'atividades de investimento', inn: 'Ingressos de Investimento', out: 'Desembolsos de Investimento' },
  fin: { table: 'Atividades de Financiamento', act: 'atividades de financiamento', inn: 'Ingressos de Financiamento', out: 'Desembolsos de Financiamento' },
};

const ext = (v: number) => fmtExtenso(v);
const pcs = (p: number | null) => (p === null ? 'n/d' : `${fmtPct(Math.abs(p))}%`);

/** Itens da linha com maior variação no mesmo sentido da variação total (sign), até n. */
function drivers(sub: SubModel, sign: 1 | -1, n: number, magnitude: boolean) {
  return sub.items
    .map((i) => ({ label: i.label, d: magnitude ? Math.abs(i.cur) - Math.abs(i.prev) : i.cur - i.prev }))
    .filter((x) => Math.sign(x.d) === sign && Math.abs(x.d) > 0)
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
    .slice(0, n);
}

function groupText(g: GroupModel, yc: number, yp: number): string {
  const nm = NAMES[g.key];
  const parts: string[] = [];

  const vIn = variation(g.in.total.cur, g.in.total.prev);
  const up = vIn.ah >= 0;
  let a = `Os ${nm.inn} apresentaram ${up ? 'aumento' : 'redução'} de ${ext(vIn.ah)}, equivalente a ${pcs(vIn.pct)} em relação ao mesmo período do exercício anterior`;
  const dIn = drivers(g.in, up ? 1 : -1, 1, false)[0];
  if (dIn) a += `, ${up ? 'impulsionado' : 'motivada'}, principalmente, ${up ? 'pelo crescimento' : 'pela redução'} de ${ext(dIn.d)} em ${dIn.label}`;
  parts.push(`${a}.`);

  const dOut = Math.abs(g.out.total.cur) - Math.abs(g.out.total.prev);
  const growth = dOut >= 0;
  const pOut = g.out.total.prev === 0 ? null : (dOut / Math.abs(g.out.total.prev)) * 100;
  const connector = growth ? (up ? 'Entretanto' : 'Por outro lado') : 'Em contrapartida';
  let qual = '';
  if (growth && up && pOut !== null && vIn.pct !== null) qual = pOut > vIn.pct ? ' em proporção superior' : ' em proporção inferior';
  let b = `${connector}, os ${nm.out} ${growth ? 'cresceram' : 'diminuíram'}${qual}, com ${growth ? 'elevação' : 'redução'} de ${pcs(pOut)}, correspondente a ${ext(dOut)}.`;
  const dr = drivers(g.out, growth ? 1 : -1, 2, true);
  if (dr.length > 0) {
    b += ` Esse ${growth ? 'acréscimo' : 'decréscimo'} se concentrou, sobretudo, em ${dr[0].label}, com ${growth ? 'aumento' : 'redução'} de ${ext(dr[0].d)}`;
    if (dr[1]) b += `, e em ${dr[1].label}, com ${growth ? 'aumento' : 'redução'} de ${ext(dr[1].d)}`;
    b += '.';
  }
  parts.push(b);

  const { cur, prev } = g.total;
  const v = variation(cur, prev);
  if (cur >= 0 && prev >= 0) {
    parts.push(`Com isso, o resultado das ${nm.act} apresentou ${v.ah >= 0 ? 'aumento' : 'redução'} de ${pcs(v.pct)}, passando de ${ext(prev)}, em ${yp}, para ${ext(cur)}, em ${yc}.`);
  } else if (cur < 0 && prev < 0) {
    parts.push(`Com isso, o resultado das ${nm.act} ficou negativo em ${ext(cur)}, frente ao resultado negativo de ${ext(prev)} em ${yp}, representando ${Math.abs(cur) > Math.abs(prev) ? 'um aumento' : 'uma redução'} de ${pcs(v.pct)} nas saídas líquidas de recursos, equivalente a ${ext(v.ah)}.`);
  } else {
    parts.push(`Com isso, o resultado das ${nm.act} passou de resultado ${prev >= 0 ? 'positivo' : 'negativo'} de ${ext(prev)}, em ${yp}, para resultado ${cur >= 0 ? 'positivo' : 'negativo'} de ${ext(cur)}, em ${yc}.`);
  }
  return parts.join(' ');
}

function netText(s: Statement, unit: string, yp: number): string {
  const { cur, prev } = s.net;
  const v = variation(cur, prev);
  const dOp = variation(s.groups.op.total.cur, s.groups.op.total.prev).ah;
  const dInv = variation(s.groups.inv.total.cur, s.groups.inv.total.prev).ah;
  const dFin = variation(s.groups.fin.total.cur, s.groups.fin.total.prev).ah;
  const down = v.ah < 0;
  let t = `A geração líquida de caixa do ${unit} foi ${cur >= 0 ? 'positiva' : 'negativa'} em ${ext(cur)}, em comparação ao resultado ${prev >= 0 ? 'positivo' : 'negativo'} de ${ext(prev)} registrado no mesmo período de ${yp}, representando ${down ? 'uma redução' : 'um aumento'} de ${pcs(v.pct)}, equivalente a ${ext(v.ah)}.`;
  const op = `${dOp < 0 ? 'pela redução' : 'pelo aumento'} de ${ext(dOp)} no fluxo das atividades operacionais`;
  const inv = `${dInv < 0 ? 'pelo aumento' : 'pela redução'} de ${ext(dInv)} nas saídas líquidas das atividades de investimento`;
  t += ` Essa ${down ? 'queda' : 'elevação'} ocorreu, principalmente, ${op} e ${inv}.`;
  if (dFin !== 0 && Math.sign(dFin) !== Math.sign(v.ah)) {
    t += ` Parte dessa ${down ? 'redução' : 'elevação'} foi compensada pela ${dFin > 0 ? 'melhoria' : 'piora'} de ${ext(dFin)} no fluxo das atividades de financiamento.`;
  }
  return t;
}

export function buildNote(p: Parsed, s: Statement, set: NoteSettings): NoteDraft {
  const per = periodLabels(p.meta);
  const g = s.groups;
  const row = (label: string, pair: { cur: number; prev: number }, strong = false): Table34Row => {
    const v = variation(pair.cur, pair.prev);
    return { label, cur: pair.cur, prev: pair.prev, ah: v.ah, ahPct: v.pct, strong };
  };
  const table = [row(NAMES.op.table, g.op.total), row(NAMES.inv.table, g.inv.total), row(NAMES.fin.table, g.fin.total), row('Resultado Financeiro do Período', s.net, true)];
  const n = set.noteNo;
  return {
    heading: `${n}. Geração Líquida de Caixa e Equivalente de Caixa`,
    intro: `A Demonstração dos Fluxos de Caixa apresentou geração líquida de caixa ${s.net.cur >= 0 ? 'positiva' : 'negativa'} de ${ext(s.net.cur)}, em consonância com o resultado financeiro evidenciado no Balanço Financeiro, conforme demonstrado a seguir:`,
    caption: `Tabela ${set.tableNo} – Geração Líquida de Caixa e Equivalentes de Caixa – Composição por Atividade`,
    dateCur: per.dateCur,
    datePrev: per.datePrev,
    table,
    sections: [
      { key: 'op', heading: `${n}.1. ${NAMES.op.table}`, text: groupText(g.op, per.yearCur, per.yearPrev) },
      { key: 'inv', heading: `${n}.2. ${NAMES.inv.table}`, text: groupText(g.inv, per.yearCur, per.yearPrev) },
      { key: 'fin', heading: `${n}.3. ${NAMES.fin.table}`, text: groupText(g.fin, per.yearCur, per.yearPrev) },
      { key: 'net', heading: `${n}.4. Geração Líquida de Caixa e Equivalentes de Caixa`, text: netText(s, set.unit, per.yearPrev) },
    ],
    header: set.headerLine || `Notas Explicativas às Demonstrações Contábeis – ${set.unit} – ${per.periodText} / Subcontabilidade – DIREF / SEFA`,
  };
}
