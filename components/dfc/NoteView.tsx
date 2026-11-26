import { RotateCcw } from 'lucide-react';
import { fmtMil, fmtPct } from '../../lib/dfc/format';
import type { NoteDraft } from '../../lib/dfc/note';

type Props = {
  draft: NoteDraft;
  texts: Record<string, string>;
  edited: Record<string, boolean>;
  onText: (key: string, v: string) => void;
  onRestore: (key: string) => void;
};

function Editable({ id, label, texts, edited, onText, onRestore }: { id: string; label: string } & Pick<Props, 'texts' | 'edited' | 'onText' | 'onRestore'>) {
  return (
    <div className="ed">
      <textarea aria-label={label} value={texts[id]} onChange={(e) => onText(id, e.target.value)} />
      {edited[id] && <button className="textbutton" onClick={() => onRestore(id)}><RotateCcw size={12} /> Restaurar rascunho</button>}
    </div>
  );
}

export default function NoteView({ draft, texts, edited, onText, onRestore }: Props) {
  const ed = { texts, edited, onText, onRestore };
  return (
    <div className="nv">
      <div className="nhead">{draft.header}</div>
      <h3>{draft.heading}</h3>
      <Editable id="intro" label="Parágrafo de abertura" {...ed} />
      <p className="warn">O app não verifica a consonância com o Balanço Financeiro; revise a frase de abertura.</p>
      <div className="cap">{draft.caption}</div>
      <div className="unit">R$ milhares</div>
      <table className="t34">
        <thead>
          <tr><th className="l">&nbsp;</th><th>{draft.dateCur}</th><th>{draft.datePrev}</th><th>AH (R$)</th><th>AH (%)</th></tr>
        </thead>
        <tbody>
          {draft.table.map((r) => (
            <tr key={r.label} className={r.strong ? 'strong' : ''}>
              <td className="l">{r.label}</td><td>{fmtMil(r.cur)}</td><td>{fmtMil(r.prev)}</td><td>{fmtMil(r.ah)}</td><td>{fmtPct(r.ahPct)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="src">Fonte: SIAFI.</div>
      {draft.sections.map((s) => (
        <div key={s.key}>
          <h4>{s.heading}</h4>
          <Editable id={s.key} label={s.heading} {...ed} />
        </div>
      ))}
    </div>
  );
}
