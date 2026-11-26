'use client';
import { useRef } from 'react';
import { Info, RotateCcw, Upload } from 'lucide-react';
import type { NoteSettings } from '../../lib/dfc/note';

type Props = {
  onFile: (f: File) => void;
  fileName: string;
  busy: boolean;
  settings: NoteSettings;
  onSettings: (s: NoteSettings) => void;
  onClear: () => void;
};

export default function Sidebar({ onFile, fileName, busy, settings, onSettings, onClear }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const set = (k: keyof NoteSettings) => (e: React.ChangeEvent<HTMLInputElement>) => onSettings({ ...settings, [k]: e.target.value });
  return (
    <aside>
      <section>
        <h2>Arquivo de origem</h2>
        <div className="drop" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f) onFile(f); }}>
          <Upload size={28} />
          <strong>{busy ? 'Lendo arquivo…' : fileName || 'Carregue o Excel da DFC'}</strong>
          <small>Excel .xls ou .xlsx · relatório do Tesouro</small>
          <button onClick={() => input.current?.click()} disabled={busy}>Selecionar arquivo</button>
          <input ref={input} type="file" accept=".xls,.xlsx" hidden onChange={(e) => { if (e.target.files?.[0]) onFile(e.target.files[0]); if (input.current) input.current.value = ''; }} />
        </div>
        <p className="helper">O arquivo é processado no seu navegador. O original não é alterado.</p>
        {fileName && <button className="textbutton" onClick={onClear}><RotateCcw size={14} /> Limpar arquivo</button>}
      </section>
      <section>
        <h2>Nota explicativa</h2>
        <label>Unidade<input value={settings.unit} onChange={set('unit')} /></label>
        <label>Número da nota<input value={settings.noteNo} onChange={set('noteNo')} /></label>
        <label>Número da tabela<input value={settings.tableNo} onChange={set('tableNo')} /></label>
        <label>Cabeçalho da nota (opcional)<input value={settings.headerLine} placeholder="Gerado a partir do período" onChange={set('headerLine')} /></label>
      </section>
      <div className="note"><Info size={18} /><p>A conferência compara os totais recalculados com os do Excel. O app não verifica a consonância com o Balanço Financeiro.</p></div>
    </aside>
  );
}
