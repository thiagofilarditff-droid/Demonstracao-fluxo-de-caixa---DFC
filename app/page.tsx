'use client';
import { useMemo, useState } from 'react';
import { ArrowRight, FileSpreadsheet } from 'lucide-react';
import Sidebar from '../components/dfc/Sidebar';
import StatementView from '../components/dfc/StatementView';
import NoteView from '../components/dfc/NoteView';
import CheckView from '../components/dfc/CheckView';
import { buildChecks } from '../lib/dfc/check';
import { parseDfc } from '../lib/dfc/parse';
import { buildStatement, type Statement } from '../lib/dfc/statement';
import { buildNote, defaultNoteSettings, type NoteSettings } from '../lib/dfc/note';
import { DfcError, type Parsed } from '../lib/dfc/types';

type Tab = 'dfc' | 'note' | 'check';
type Model = { parsed: Parsed; statement: Statement };

export default function Page() {
  const [model, setModel] = useState<Model | null>(null);
  const [fileName, setFileName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [settings, setSettings] = useState<NoteSettings>(defaultNoteSettings);
  const [tab, setTab] = useState<Tab>('dfc');
  const [overrides, setOverrides] = useState<Record<string, string>>({});

  const checks = useMemo(() => (model ? buildChecks(model.parsed, model.statement) : []), [model]);
  const failures = checks.filter((c) => !c.ok).length;
  const draft = useMemo(() => (model ? buildNote(model.parsed, model.statement, settings) : null), [model, settings]);
  const texts = useMemo(() => {
    if (!draft) return {};
    const base: Record<string, string> = { intro: draft.intro, ...Object.fromEntries(draft.sections.map((s) => [s.key, s.text])) };
    return { ...base, ...overrides };
  }, [draft, overrides]);
  const edited = useMemo(() => Object.fromEntries(Object.keys(overrides).map((k) => [k, true])), [overrides]);

  async function load(f: File) {
    setError('');
    if (!/\.xlsx?$/i.test(f.name)) return setError('Selecione um arquivo Excel .xls ou .xlsx.');
    if (f.size > 15 * 1024 * 1024) return setError('O limite é 15 MB. Envie apenas o relatório da DFC.');
    if (Object.keys(overrides).length > 0 && !window.confirm('Há textos da nota editados. Carregar um novo arquivo vai descartá-los. Continuar?')) return;
    setBusy(true);
    try {
      const parsed = parseDfc(new Uint8Array(await f.arrayBuffer()));
      setModel({ parsed, statement: buildStatement(parsed) });
      setOverrides({});
      setFileName(f.name);
      setTab('dfc');
    } catch (e) {
      setError(e instanceof DfcError ? e.message : 'Não foi possível ler o arquivo.');
    } finally {
      setBusy(false);
    }
  }

  function clear() { setModel(null); setFileName(''); setError(''); setOverrides({}); }

  const tabs = useMemo(() => [['dfc', 'Demonstração'], ['note', 'Prévia da nota'], ['check', 'Conferência']] as const, []);

  return (
    <>
      <header>
        <div className="brand"><span className="unit-name"><strong>SUCONT-2</strong><span>Divisão de Análise e Procedimentos Contábeis</span></span></div>
        <span className="pill">DFC · NOTA EXPLICATIVA</span>
      </header>
      <main>
        <div className="steps"><span><b>1</b> Carregar Excel</span><ArrowRight size={15} /><span><b>2</b> Conferir</span><ArrowRight size={15} /><span><b>3</b> Exportar Word</span></div>
        <div className="workspace">
          <Sidebar onFile={load} fileName={fileName} busy={busy} settings={settings} onSettings={setSettings} onClear={clear} />
          <article>
            <div className="toolbar">
              <div className="tabs">{tabs.map(([k, label]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{label}{k === 'check' && model && <span className={`badge ${failures ? 'bad' : 'ok'}`}>{failures ? failures : 'OK'}</span>}</button>)}</div>
              <div className="actions" />
            </div>
            {error && <div className="error" role="alert">{error}</div>}
            {!model ? (
              <div className="empty-state"><FileSpreadsheet size={40} /><h2>Carregue o Excel da DFC</h2><p>O relatório do Tesouro (BGU-DFC) em .xls ou .xlsx. Tudo é processado no seu navegador.</p></div>
            ) : tab === 'dfc' ? (
              <StatementView statement={model.statement} meta={model.parsed.meta} ne={settings.noteNo} />
            ) : tab === 'note' && draft ? (
              <NoteView draft={draft} texts={texts} edited={edited} onText={(k, v) => setOverrides((o) => ({ ...o, [k]: v }))} onRestore={(k) => setOverrides((o) => Object.fromEntries(Object.entries(o).filter(([x]) => x !== k)))} />
            ) : tab === 'check' ? (
              <CheckView rows={checks} yearCur={model.parsed.meta.year} yearPrev={model.parsed.meta.year - 1} />
            ) : null}
          </article>
        </div>
      </main>
    </>
  );
}
