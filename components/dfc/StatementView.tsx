import { fmtMil } from '../../lib/dfc/format';
import { periodLabels } from '../../lib/dfc/period';
import type { Statement } from '../../lib/dfc/statement';
import type { Meta } from '../../lib/dfc/types';

export default function StatementView({ statement, meta, ne }: { statement: Statement; meta: Meta; ne: string }) {
  const per = periodLabels(meta);
  return (
    <div className="sv">
      <h3>Demonstração dos Fluxos de Caixa</h3>
      <div className="unit">R$ milhares</div>
      <table className="dfc">
        <thead>
          <tr><th className="l">&nbsp;</th><th>NE</th><th>{per.yearCur}</th><th>{per.yearPrev}</th></tr>
        </thead>
        <tbody>
          {statement.lines.map((l, i) => {
            const label = l.kind === 'group' ? `${l.label} (${l.numeral})` : l.kind === 'net' ? `${l.label} (IV = I + II + III)` : l.label;
            return (
              <tr key={i} className={`k-${l.kind}`}>
                <td className="l">{label}</td>
                <td className="ne">{l.kind === 'net' ? ne : ''}</td>
                <td>{fmtMil(l.cur)}</td>
                <td>{fmtMil(l.prev)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <div className="src">Fonte: SIAFI</div>
    </div>
  );
}
