import { normalize } from './parse';
import { DfcError, type Pair, type Parsed } from './types';

export type GroupKey = 'op' | 'inv' | 'fin';
export type Item = { label: string; cur: number; prev: number };
export type SubModel = { label: string; total: Pair; items: Item[] };
export type GroupModel = { key: GroupKey; label: string; numeral: 'I' | 'II' | 'III'; total: Pair; in: SubModel; out: SubModel };
export type Line = { kind: 'group' | 'sub' | 'item' | 'net' | 'cashStart' | 'cashEnd'; label: string; cur: number; prev: number; numeral?: string };
export type Statement = { lines: Line[]; groups: Record<GroupKey, GroupModel>; net: Pair; cashStart: Pair; cashEnd: Pair };

const NUMERAL = { op: 'I', inv: 'II', fin: 'III' } as const;
const GROUP_NAME = { op: 'ATIVIDADES OPERACIONAIS', inv: 'ATIVIDADES DE INVESTIMENTO', fin: 'ATIVIDADES DE FINANCIAMENTO' } as const;
const SMALL = new Set(['de', 'e', 'da', 'do', 'das', 'dos']);

function titleCase(s: string): string {
  return s.toLowerCase().split(' ').map((w, i) => (i > 0 && SMALL.has(w) ? w : w.charAt(0).toUpperCase() + w.slice(1))).join(' ');
}

function subLabel(raw: string): string {
  const n = normalize(raw);
  if (n === 'ingressos operacionais') return 'Ingressos';
  if (n === 'desembolsos operacionais') return 'Desembolsos';
  return titleCase(raw);
}

function classify(raw: string): GroupKey | 'net' | 'cashStart' | 'cashEnd' | null {
  const n = normalize(raw);
  if (n.startsWith('geracao liquida')) return 'net';
  if (n.startsWith('caixa') && n.includes('inicial')) return 'cashStart';
  if (n.startsWith('caixa') && n.includes('final')) return 'cashEnd';
  if (n.includes('atividades operacionais')) return 'op';
  if (n.includes('atividades de investimento')) return 'inv';
  if (n.includes('atividades de financiamento')) return 'fin';
  return null;
}

const emptySub = (): SubModel => ({ label: '', total: { cur: 0, prev: 0 }, items: [] });

export function buildStatement(p: Parsed): Statement {
  const lines: Line[] = [];
  const groups: Partial<Record<GroupKey, GroupModel>> = {};
  const singles: Partial<Record<'net' | 'cashStart' | 'cashEnd', Pair>> = {};
  const hasSub: Record<string, boolean> = {};
  let g: GroupModel | null = null;
  let sub: SubModel | null = null;

  for (const r of p.rows) {
    if (r.level === 0) {
      g = null; sub = null;
      const k = classify(r.label);
      if (k === 'op' || k === 'inv' || k === 'fin') {
        g = { key: k, label: r.label, numeral: NUMERAL[k], total: { cur: r.cur, prev: r.prev }, in: emptySub(), out: emptySub() };
        groups[k] = g;
        lines.push({ kind: 'group', label: r.label, cur: r.cur, prev: r.prev, numeral: g.numeral });
      } else if (k) {
        singles[k] = { cur: r.cur, prev: r.prev };
        const label = k === 'net' ? r.label : k === 'cashStart' ? 'Caixa e Equivalente de Caixa Inicial' : 'Caixa e Equivalente de Caixa Final';
        lines.push({ kind: k, label, cur: r.cur, prev: r.prev });
      }
    } else if (r.level === 1 && g) {
      const n = normalize(r.label);
      const which = n.startsWith('ingressos') ? 'in' : n.startsWith('desembolsos') ? 'out' : null;
      sub = null;
      if (which) {
        sub = g[which];
        sub.label = subLabel(r.label);
        sub.total = { cur: r.cur, prev: r.prev };
        hasSub[`${g.key}.${which}`] = true;
        lines.push({ kind: 'sub', label: sub.label, cur: r.cur, prev: r.prev });
      }
    } else if (r.level === 2 && g && sub) {
      sub.items.push({ label: r.label, cur: r.cur, prev: r.prev });
      lines.push({ kind: 'item', label: r.label, cur: r.cur, prev: r.prev });
    }
  }

  for (const k of ['op', 'inv', 'fin'] as const) {
    if (!groups[k]) throw new DfcError(`Grupo não encontrado no arquivo: ${GROUP_NAME[k]}.`);
    if (!hasSub[`${k}.in`] || !hasSub[`${k}.out`]) throw new DfcError(`Faltam as linhas de ingressos/desembolsos em ${GROUP_NAME[k]}.`);
  }
  for (const [k, name] of [['net', 'GERAÇÃO LÍQUIDA DE CAIXA'], ['cashStart', 'CAIXA E EQUIVALENTES DE CAIXA INICIAL'], ['cashEnd', 'CAIXA E EQUIVALENTE DE CAIXA FINAL']] as const) {
    if (!singles[k]) throw new DfcError(`Linha não encontrada no arquivo: ${name}.`);
  }
  return { lines, groups: groups as Record<GroupKey, GroupModel>, net: singles.net!, cashStart: singles.cashStart!, cashEnd: singles.cashEnd! };
}
