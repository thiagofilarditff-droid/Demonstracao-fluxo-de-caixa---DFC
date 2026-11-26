import type { CheckRow } from '../../lib/dfc/check';

const n2 = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const diff = (a: number, b: number) => { const d = a - b; return Math.abs(d) < 0.005 ? '0,00' : n2(d); };

export default function CheckView({ rows, yearCur, yearPrev }: { rows: CheckRow[]; yearCur: number; yearPrev: number }) {
  const bad = rows.filter((r) => !r.ok).length;
  return (
    <div className="cv">
      <div className={`sum ${bad ? 'bad' : 'ok'}`} role="status">
        {bad ? `${bad} divergência${bad > 1 ? 's' : ''} encontrada${bad > 1 ? 's' : ''}. Revise as linhas em vermelho.` : 'Todos os totais da demonstração diagramada conferem com o Excel.'}
      </div>
      <p className="helper">Valores em R$ milhares, com centavos, sem arredondar. Tolerância de 0,02. Diagramada = soma recalculada das linhas exibidas.</p>
      <div className="scroll">
        <table>
          <thead>
            <tr><th rowSpan={2} className="l">Item</th><th colSpan={3}>{yearCur}</th><th colSpan={3}>{yearPrev}</th><th rowSpan={2}>Status</th></tr>
            <tr><th>Excel</th><th>Diagramada</th><th>Diferença</th><th>Excel</th><th>Diagramada</th><th>Diferença</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className={r.ok ? '' : 'bad'}>
                <td className="l">{r.label}</td>
                <td>{n2(r.excelCur)}</td><td>{n2(r.diagCur)}</td><td>{diff(r.diagCur, r.excelCur)}</td>
                <td>{n2(r.excelPrev)}</td><td>{n2(r.diagPrev)}</td><td>{diff(r.diagPrev, r.excelPrev)}</td>
                <td className="st">{r.ok ? 'OK' : 'Divergente'}{r.ok && r.displayDiff ? <small title="Os valores arredondados exibidos na tela diferem em 1 por causa do arredondamento."> · arredondamento</small> : null}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
