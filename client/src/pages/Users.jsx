import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext';
import { ErrorText, fmtDate } from '../components/ui';

const ROLES = [
  ['admin', 'Admin'],
  ['lead_analyst', 'Lead analyst'],
  ['reviewer', 'Reviewer'],
];

export default function Users() {
  const { user: me } = useAuth();
  const [users, setUsers] = useState(null);
  const [err, setErr] = useState('');
  const [note, setNote] = useState('');

  useEffect(() => {
    api.get('/auth/users').then((r) => setUsers(r.data)).catch((e) => setErr(errMsg(e)));
  }, []);

  const changeRole = async (u, role) => {
    setErr(''); setNote('');
    try {
      const r = await api.put(`/auth/users/${u._id}/role`, { role });
      setUsers(users.map((x) => (x._id === u._id ? r.data : x)));
      setNote(`${u.name} is now ${ROLES.find((x) => x[0] === role)[1]}. They need to sign out and sign in again to see the change.`);
    } catch (e) { setErr(errMsg(e)); }
  };

  return (
    <>
      <h2 className="page-title">Users and roles</h2>
      <p className="muted">Everyone who has created an account. New accounts start as Reviewer.</p>
      <ErrorText msg={err} />
      {note && <p className="muted" role="status">{note}</p>}
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Joined</th><th>Role</th></tr></thead>
          <tbody>
            {users?.map((u) => (
              <tr key={u._id}>
                <td>{u.name}{u._id === me._id && <span className="muted small"> (you)</span>}</td>
                <td>{u.email}</td>
                <td>{fmtDate(u.createdAt)}</td>
                <td>
                  <select value={u.role} disabled={u._id === me._id} onChange={(e) => changeRole(u, e.target.value)}>
                    {ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!users && !err && <p className="muted pad">Loading users…</p>}
      </div>
    </>
  );
}