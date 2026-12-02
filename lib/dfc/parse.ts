import * as XLSX from 'xlsx';
import { DfcError, type Meta, type Parsed, type RawRow } from './types';

export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}

const MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const SHEET = 'RelatorioDemonstracoesVariacoes';
const NOT_DFC = 'Não consegui ler este arquivo como planilha do Tesouro (.xls/.xlsx).';

// Aceita "SET (FECHADO)", "3º TRIMESTRE (FECHADO)" (trimestre = último mês do trimestre) e "1º SEMESTRE".
export function monthFromPeriod(periodo: string): number {
  const n = normalize(periodo);
  const q = n.match(/(\d)\s*[º°o]?\s*trimestre/);
  if (q && +q[1] >= 1 && +q[1] <= 4) return +q[1] * 3;
  const sem = n.match(/(\d)\s*[º°o]?\s*semestre/);
  if (sem && +sem[1] >= 1 && +sem[1] <= 2) return +sem[1] * 6;
  return MESES.indexOf(n.slice(0, 3)) + 1;
}

const str = (v: unknown) => (typeof v === 'string' ? v : v == null ? '' : String(v));

function toNumber(v: unknown, where: string): number {
  if (typeof v === 'number') return v;
  const s = str(v).trim();
  if (s === '' || s === '-') return 0;
  throw new DfcError(`Valor inesperado "${s}" em "${where}". O arquivo não está no formato do relatório do Tesouro.`);
}

export function parseDfc(data: Uint8Array): Parsed {
  let grid: unknown[][];
  try {
    const wb = XLSX.read(data, { type: 'array' });
    const name = wb.SheetNames.includes(SHEET) ? SHEET : wb.SheetNames[0];
    if (!name) throw new Error('sem planilhas');
    grid = XLSX.utils.sheet_to_json<unknown[]>(wb.Sheets[name], { header: 1, raw: true, defval: '' });
  } catch {
    throw new DfcError(NOT_DFC);
  }

  let labelCol = -1;
  for (const row of grid) {
    const c = row.findIndex((v) => normalize(str(v)) === 'titulo');
    if (c >= 0) { labelCol = c; break; }
  }
  if (labelCol < 0) throw new DfcError(NOT_DFC);

  const meta: Record<string, string> = {};
  let yearRow = -1, curCol = -1, prevCol = -1;
  for (let r = 0; r < grid.length && yearRow < 0; r++) {
    const row = grid[r];
    const label = normalize(str(row[labelCol]));
    const first = row.slice(labelCol + 1).map(str).find((s) => s.trim() !== '');
    if (['titulo', 'subtitulo', 'orgao superior', 'exercicio', 'periodo', 'emissao'].includes(label) && first !== undefined) meta[label] = first.trim();
    const yc = row.map((v, i) => (/^\d{4}$/.test(str(v).trim()) ? i : -1)).filter((i) => i >= 0);
    if (label !== 'exercicio' && yc.length >= 2) { yearRow = r; [curCol, prevCol] = yc; }
  }
  if (yearRow < 0) throw new DfcError('Não encontrei a linha de anos (ex.: 2026 | 2025) no arquivo.');
  if (!meta['periodo']) throw new DfcError('Não encontrei o PERÍODO no cabeçalho do arquivo.');
  if (!meta['exercicio']) throw new DfcError('Não encontrei o EXERCÍCIO no cabeçalho do arquivo.');

  const month = monthFromPeriod(meta['periodo']);
  if (month < 1) throw new DfcError(`Não reconheci o mês em PERÍODO ("${meta['periodo']}").`);
  const year = Number(meta['exercicio']);
  if (!Number.isInteger(year)) throw new DfcError(`EXERCÍCIO inválido ("${meta['exercicio']}").`);

  const rows: RawRow[] = [];
  for (let r = yearRow + 1; r < grid.length; r++) {
    const raw = str(grid[r][labelCol]);
    if (raw.trim() === '') continue;
    const spaces = raw.length - raw.trimStart().length;
    const label = raw.trim();
    rows.push({ label, level: Math.floor(spaces / 4), cur: toNumber(grid[r][curCol], label), prev: toNumber(grid[r][prevCol], label) });
  }
  if (rows.length === 0) throw new DfcError('O arquivo não tem linhas de dados abaixo do cabeçalho.');

  const m: Meta = {
    title: meta['titulo'] ?? '',
    subtitle: meta['subtitulo'] ?? '',
    orgSuperior: meta['orgao superior'] ?? '',
    year,
    month,
    periodRaw: meta['periodo'],
    issued: meta['emissao'] ?? '',
  };
  return { meta: m, rows };
}
