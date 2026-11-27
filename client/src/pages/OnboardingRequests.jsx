import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { ErrorText, fmtDate } from '../components/ui';

const STATUSES = ['New', 'Contacted', 'Onboarded'];

export default function OnboardingRequests() {
  const [rows, setRows] = useState(null);
  const [filter, setFilter] = useState('');
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get('/onboarding').then((r) => setRows(r.data)).catch((e) => setErr(errMsg(e)));
  }, []);

  const setStatus = async (row, status) => {
    try {
      const r = await api.put(`/onboarding/${row._id}`, { status });
      setRows(rows.map((x) => (x._id === row._id ? r.data : x)));
    } catch (e) { setErr(errMsg(e)); }
  };

  const shown = rows ? rows.filter((r) => !filter || r.status === filter) : null;

  return (
    <>
      <h2 className="page-title">Onboarding requests</h2>
      <p className="muted">Requests submitted from the landing page.</p>
      <div className="toolbar">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All statuses</option>
          {STATUSES.map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <ErrorText msg={err} />
      <div className="card table-wrap">
        <table>
          <thead>
            <tr><th>Company</th><th>Contact</th><th>Role</th><th>Deal volume</th><th>Tax areas</th><th>Received</th><th>Status</th></tr>
          </thead>
          <tbody>
            {shown?.map((r) => (
              <tr key={r._id}>
                <td>{r.company}{r.message && <div className="muted small">{r.message}</div>}</td>
                <td>{r.contactName}<div className="small"><a href={`mailto:${r.email}`}>{r.email}</a></div>{r.phone && <div className="muted small">{r.phone}</div>}</td>
                <td>{r.role}</td>
                <td>{r.dealVolume}</td>
                <td>{r.taxAreas?.length ? r.taxAreas.join(', ') : '—'}</td>
                <td>{fmtDate(r.createdAt)}</td>
                <td>
                  <select value={r.status} onChange={(e) => setStatus(r, e.target.value)}>
                    {STATUSES.map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shown && shown.length === 0 && <p className="muted pad">No requests yet.</p>}
        {!shown && !err && <p className="muted pad">Loading requests…</p>}
      </div>
    </>
  );
}