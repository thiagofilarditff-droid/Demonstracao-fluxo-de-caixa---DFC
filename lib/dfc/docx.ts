import { AlignmentType, BorderStyle, Document, Packer, Paragraph, ShadingType, Table, TableCell, TableRow, TextRun, WidthType } from 'docx';
import { fmtMil, fmtPct } from './format';
import type { NoteDraft } from './note';
import { periodLabels } from './period';
import type { Statement } from './statement';
import type { Meta } from './types';

export type DocxInput = {
  parts: 'all' | 'dfc' | 'note';
  meta: Meta;
  statement: Statement;
  ne: string;
  note: NoteDraft;
  texts: Record<string, string>;
};

const BLUE = '305496';
const LIGHT = 'DEEAF6';
const FONT = 'Times New Roman';
const A4 = { width: 11906, height: 16838 };
const MARGIN = 1134; // 2 cm
const TABLE_W = A4.width - 2 * MARGIN;
const SZ = 19; // 9,5 pt (meio-ponto)

type CellOpts = { bold?: boolean; color?: string; fill?: string; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; indent?: number; width: number };

function cell(text: string, o: CellOpts): TableCell {
  return new TableCell({
    width: { size: o.width, type: WidthType.DXA },
    shading: o.fill ? { type: ShadingType.CLEAR, fill: o.fill, color: 'auto' } : undefined,
    margins: { top: 15, bottom: 15, left: 80, right: 80 },
    children: [new Paragraph({ alignment: o.align ?? AlignmentType.LEFT, indent: o.indent ? { left: o.indent } : undefined, spacing: { before: 0, after: 0 }, children: [new TextRun({ text, bold: o.bold, color: o.color, size: SZ })] })],
  });
}

const NO_BORDER = { style: BorderStyle.NONE, size: 0, color: 'auto' };
const noBorders = { top: NO_BORDER, bottom: NO_BORDER, left: NO_BORDER, right: NO_BORDER, insideHorizontal: NO_BORDER, insideVertical: NO_BORDER };

function para(text: string, o: { bold?: boolean; size?: number; align?: (typeof AlignmentType)[keyof typeof AlignmentType]; before?: number; after?: number } = {}): Paragraph {
  return new Paragraph({ alignment: o.align, spacing: { before: o.before ?? 0, after: o.after ?? 0 }, children: [new TextRun({ text, bold: o.bold, size: o.size })] });
}

const textParas = (text: string, size = 22) => text.split(/\r?\n/).filter((t) => t.trim() !== '').map((t) => para(t, { size, align: AlignmentType.JUSTIFIED, after: 120 }));

function dfcChildren(i: DocxInput): (Paragraph | Table)[] {
  const per = periodLabels(i.meta);
  const w = [5600, 600, 1719, 1719];
  const R = AlignmentType.RIGHT;
  const head = new TableRow({ tableHeader: true, children: [cell('', { width: w[0], fill: BLUE }), cell('NE', { width: w[1], fill: BLUE, color: 'FFFFFF', bold: true, align: AlignmentType.CENTER }), cell(String(per.yearCur), { width: w[2], fill: BLUE, color: 'FFFFFF', bold: true, align: R }), cell(String(per.yearPrev), { width: w[3], fill: BLUE, color: 'FFFFFF', bold: true, align: R })] });
  const rows = i.statement.lines.map((l) => {
    const label = l.kind === 'group' ? `${l.label} (${l.numeral})` : l.kind === 'net' ? `${l.label} (IV = I + II + III)` : l.label;
    const bold = l.kind !== 'item';
    const band = l.kind === 'net';
    const o = { bold, fill: band ? BLUE : undefined, color: band ? 'FFFFFF' : undefined };
    const indent = l.kind === 'sub' ? 170 : l.kind === 'item' ? 340 : 0;
    return new TableRow({ cantSplit: true, children: [cell(label, { ...o, width: w[0], indent }), cell(band ? i.ne : '', { ...o, width: w[1], align: AlignmentType.CENTER }), cell(fmtMil(l.cur), { ...o, width: w[2], align: R }), cell(fmtMil(l.prev), { ...o, width: w[3], align: R })] });
  });
  return [
    para('Demonstração dos Fluxos de Caixa', { bold: true, size: 24, align: AlignmentType.CENTER, after: 60 }),
    para('R$ milhares', { size: 20, align: R }),
    new Table({ width: { size: TABLE_W, type: WidthType.DXA }, columnWidths: w, borders: noBorders, rows: [head, ...rows] }),
    para('Fonte: SIAFI', { size: 18, before: 60 }),
  ];
}

function noteChildren(i: DocxInput): (Paragraph | Table)[] {
  const n = i.note;
  const R = AlignmentType.RIGHT;
  const w = [3238, 1600, 1600, 1600, 1600];
  const h = (t: string, a: (typeof AlignmentType)[keyof typeof AlignmentType] = R) => cell(t, { width: w[0], fill: LIGHT, bold: true, align: a });
  const head = new TableRow({ tableHeader: true, children: [h('', AlignmentType.LEFT), ...[n.dateCur, n.datePrev, 'AH (R$)', 'AH (%)'].map((t, k) => cell(t, { width: w[k + 1], fill: LIGHT, bold: true, align: R }))] });
  const rows = n.table.map((r) => {
    const o = { bold: r.strong, fill: r.strong ? BLUE : undefined, color: r.strong ? 'FFFFFF' : undefined };
    return new TableRow({ cantSplit: true, children: [cell(r.label, { ...o, width: w[0] }), cell(fmtMil(r.cur), { ...o, width: w[1], align: R }), cell(fmtMil(r.prev), { ...o, width: w[2], align: R }), cell(fmtMil(r.ah), { ...o, width: w[3], align: R }), cell(fmtPct(r.ahPct), { ...o, width: w[4], align: R })] });
  });
  const out: (Paragraph | Table)[] = [
    new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 240 }, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: '808080', space: 4 } }, children: [new TextRun({ text: n.header, size: 18 })] }),
    para(n.heading, { bold: true, size: 24, after: 120 }),
    ...textParas(i.texts.intro ?? n.intro),
    para(n.caption, { bold: true, size: 20, before: 120 }),
    para('R$ milhares', { size: 18, align: R }),
    new Table({ width: { size: TABLE_W, type: WidthType.DXA }, columnWidths: w, borders: noBorders, rows: [head, ...rows] }),
    para('Fonte: SIAFI.', { size: 18, before: 60, after: 120 }),
  ];
  for (const s of n.sections) out.push(para(s.heading, { bold: true, size: 22, before: 200, after: 80 }), ...textParas(i.texts[s.key] ?? s.text));
  return out;
}

function makeDoc(i: DocxInput): Document {
  const page = { size: { width: A4.width, height: A4.height }, margin: { top: MARGIN, bottom: MARGIN, left: MARGIN, right: MARGIN } };
  const sections = [];
  if (i.parts !== 'note') sections.push({ properties: { page }, children: dfcChildren(i) });
  if (i.parts !== 'dfc') sections.push({ properties: { page }, children: noteChildren(i) });
  return new Document({ styles: { default: { document: { run: { font: FONT, size: 22 } } } }, sections });
}

export async function buildDocxBytes(i: DocxInput): Promise<Uint8Array> {
  return new Uint8Array(await Packer.toArrayBuffer(makeDoc(i)));
}

export async function buildDocxBlob(i: DocxInput): Promise<Blob> {
  const buf = await Packer.toArrayBuffer(makeDoc(i));
  return new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
