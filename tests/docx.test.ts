import { readFileSync } from 'node:fs';
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, test } from 'vitest';
import { parseDfc } from '../lib/dfc/parse';
import { buildStatement } from '../lib/dfc/statement';
import { buildNote, defaultNoteSettings } from '../lib/dfc/note';
import { buildDocxBytes, type DocxInput } from '../lib/dfc/docx';

const p = parseDfc(new Uint8Array(readFileSync('tests/fixtures/BGU-DFC-Mes09.xls')));
const statement = buildStatement(p);
const note = buildNote(p, statement, defaultNoteSettings);
const texts = { intro: note.intro, ...Object.fromEntries(note.sections.map((s) => [s.key, s.text])), op: 'TEXTO EDITADO\nsegundo parágrafo' };
const input = (parts: DocxInput['parts']): DocxInput => ({ parts, meta: p.meta, statement, ne: '20', note, texts });
const xml = async (parts: DocxInput['parts']) => {
  const files = unzipSync(await buildDocxBytes(input(parts)));
  return strFromU8(files['word/document.xml']);
};

describe('buildDocxBytes', () => {
  test('all: demonstração e nota com valores do modelo e texto editado', async () => {
    const x = await xml('all');
    for (const s of ['Demonstração dos Fluxos de Caixa', '989.334', '(1.478.646)', 'Fonte: SIAFI', 'Tabela 34', '(3.681.291)', '20.1. Atividades Operacionais', 'TEXTO EDITADO', 'segundo parágrafo', 'Notas Explicativas às Demonstrações Contábeis'])
      expect(x).toContain(s);
    expect(x).not.toContain('Os Ingressos Operacionais apresentaram');
  });
  test('dfc: sem a nota', async () => {
    const x = await xml('dfc');
    expect(x).toContain('Receita de Serviços');
    expect(x).not.toContain('Tabela 34');
  });
  test('note: sem a demonstração', async () => {
    const x = await xml('note');
    expect(x).toContain('Tabela 34');
    expect(x).not.toContain('Receita de Serviços');
  });
  test('A4 retrato e seções separadas para as duas partes', async () => {
    const x = await xml('all');
    expect(x).toContain('w:w="11906"');
    expect(x).toContain('w:h="16838"');
    expect((x.match(/<w:sectPr/g) ?? []).length).toBeGreaterThanOrEqual(2);
  });
  test('fonte Times New Roman', async () => {
    const files = unzipSync(await buildDocxBytes(input('all')));
    expect(strFromU8(files['word/styles.xml'])).toContain('Times New Roman');
  });
});
