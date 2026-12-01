import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { ErrorText } from './ui';

const ENTITIES = ['Deal', 'Document', 'Checklist item', 'Liability', 'User'];
const when = (d) =>
  new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });

export default function ActivityTable({ url, showDeal }) {
  const [rows, setRows] = useState(null);
  const [entity, setEntity] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => { api.get(url).then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e))); }, [url]);

  const shown = rows ? rows.filter((r) => !entity || r.entity === entity) : null;

  return (
    <>
      <div className="toolbar">
        <select value={entity} onChange={(e) => setEntity(e.target.value)}>
          <option value="">All activity</option>
          {ENTITIES.map((e) => <option key={e}>{e}</option>)}
        </select>
      </div>
      <ErrorText msg={err} />
      <div className="card table-wrap">
        <table>
          <thead><tr><th>When</th><th>Who</th><th>What happened</th>{showDeal && <th>Deal</th>}</tr></thead>
          <tbody>
            {shown?.map((r) => (
              <tr key={r._id}>
                <td>{when(r.createdAt)}</td>
                <td>{r.userName}<div className="muted small">{r.userRole}</div></td>
                <td>{r.summary}</td>
                {showDeal && <td>{r.dealName || '—'}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {shown && shown.length === 0 && <p className="muted pad">No activity yet.</p>}
        {!shown && !err && <p className="muted pad">Loading activity…</p>}
      </div>
    </>
  );
}