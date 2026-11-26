'use client';
import { useMemo, useState } from 'react';
import { ArrowRight, FileSpreadsheet } from 'lucide-react';
import Sidebar from '../components/dfc/Sidebar';
import StatementView from '../components/dfc/StatementView';
import { parseDfc } from '../lib/dfc/parse';
import { buildStatement, type Statement } from '../lib/dfc/statement';
import { defaultNoteSettings, type NoteSettings } from '../lib/dfc/note';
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

  async function load(f: File) {
    setError('');
    if (!/\.xlsx?$/i.test(f.name)) return setError('Selecione um arquivo Excel .xls ou .xlsx.');
    if (f.size > 15 * 1024 * 1024) return setError('O limite é 15 MB. Envie apenas o relatório da DFC.');
    setBusy(true);
    try {
      const parsed = parseDfc(new Uint8Array(await f.arrayBuffer()));
      setModel({ parsed, statement: buildStatement(parsed) });
      setFileName(f.name);
      setTab('dfc');
    } catch (e) {
      setError(e instanceof DfcError ? e.message : 'Não foi possível ler o arquivo.');
    } finally {
      setBusy(false);
    }
  }

  function clear() { setModel(null); setFileName(''); setError(''); }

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
              <div className="tabs">{tabs.map(([k, label]) => <button key={k} className={tab === k ? 'active' : ''} onClick={() => setTab(k)}>{label}</button>)}</div>
              <div className="actions" />
            </div>
            {error && <div className="error" role="alert">{error}</div>}
            {!model ? (
              <div className="empty-state"><FileSpreadsheet size={40} /><h2>Carregue o Excel da DFC</h2><p>O relatório do Tesouro (BGU-DFC) em .xls ou .xlsx. Tudo é processado no seu navegador.</p></div>
            ) : tab === 'dfc' ? (
              <StatementView statement={model.statement} meta={model.parsed.meta} ne={settings.noteNo} />
            ) : (
              <div className="empty-state"><p>Em construção.</p></div>
            )}
          </article>
        </div>
      </main>
    </>
  );
}
