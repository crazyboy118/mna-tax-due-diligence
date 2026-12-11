import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api, { errMsg } from '../api';
import { useAuth } from '../AuthContext';
import { Badge, Modal, ErrorText, fmtMoney, fmtDate } from '../components/ui';
import DocumentsTab from '../components/DocumentsTab';
import ChecklistTab from '../components/ChecklistTab';
import LiabilitiesTab from '../components/LiabilitiesTab';

const STATUSES = ['Initiated', 'In Review', 'On Hold', 'Completed'];
const TABS = [['documents', 'Documents'], ['checklist', 'Checklist'], ['liabilities', 'Liabilities']];

export default function DealDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { user, canEdit } = useAuth();
  const [deal, setDeal] = useState(null);
  const [tab, setTab] = useState('documents');
  const [err, setErr] = useState('');

  // Edit team
  const [teamOpen, setTeamOpen] = useState(false);
  const [users, setUsers] = useState([]);
  const [sel, setSel] = useState([]);
  const [teamErr, setTeamErr] = useState('');
  const [saving, setSaving] = useState(false);
  const myId = user._id || user.id;

  useEffect(() => { api.get(`/deals/${id}`).then((r) => setDeal(r.data)).catch((e) => setErr(errMsg(e))); }, [id]);

  const changeStatus = async (status) => {
    try { await api.put(`/deals/${id}`, { status }); setDeal({ ...deal, status }); }
    catch (e) { setErr(errMsg(e)); }
  };
  const downloadReport = async () => {
    try {
      const r = await api.get(`/deals/${id}/report`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url; a.download = `due-diligence-${deal.name}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { setErr('Could not generate the report'); }
  };
  const remove = async () => {
    if (!window.confirm('Delete this deal with all its documents, checklist and liabilities?')) return;
    try { await api.delete(`/deals/${id}`); nav('/deals'); } catch (e) { setErr(errMsg(e)); }
  };

  const openTeam = () => {
    setSel(deal.team.map((t) => t._id));
    setTeamErr('');
    setTeamOpen(true);
    api.get('/auth/users').then((r) => setUsers(r.data)).catch((e) => setTeamErr(errMsg(e)));
  };
  const toggle = (uid) => setSel((s) => (s.includes(uid) ? s.filter((x) => x !== uid) : [...s, uid]));
  const saveTeam = async () => {
    const isAdmin = user.role === 'admin';
    const isCreator = deal.createdBy?._id === myId;
    const losesAccess = !isAdmin && !isCreator && !sel.includes(myId);
    if (losesAccess && !window.confirm('You removed yourself from this deal. You will no longer be able to open it. Continue?')) return;
    setSaving(true); setTeamErr('');
    try {
      const r = await api.put(`/deals/${id}/team`, { team: sel });
      setDeal({ ...deal, team: r.data.team });
      setTeamOpen(false);
      if (losesAccess) nav('/deals');
    } catch (e) { setTeamErr(errMsg(e)); }
    finally { setSaving(false); }
  };

  if (err && !deal) return <ErrorText msg={err} />;
  if (!deal) return <p className="muted">Loading deal…</p>;

  return (
    <>
      <div className="row-between">
        <div>
          <h2 className="page-title">{deal.name}</h2>
          <p className="muted">{deal.buyerCompany} acquiring {deal.targetCompany}</p>
        </div>
        <div className="actions">
          {canEdit
            ? <select value={deal.status} onChange={(e) => changeStatus(e.target.value)}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
            : <Badge value={deal.status} />}
          {user.role === 'admin' && <button className="btn danger" onClick={remove}>Delete deal</button>}
          <button className="btn" onClick={downloadReport}>Download report</button>
        </div>
      </div>
      <ErrorText msg={err} />
      <div className="facts card">
        <div><span>Deal value</span><b>{fmtMoney(deal.dealValue)}</b></div>
        <div><span>Deadline</span><b>{fmtDate(deal.deadline)}</b></div>
        <div><span>Created by</span><b>{deal.createdBy?.name}</b></div>
        <div>
          <span>Team</span>
          <b>{deal.team.length ? deal.team.map((t) => t.name).join(', ') : 'No members yet'}</b>
          {canEdit && <button className="btn" onClick={openTeam}>Edit team</button>}
        </div>
      </div>
      {deal.description && <p className="desc">{deal.description}</p>}

      <div className="tabs" role="tablist">
        {TABS.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{label}</button>
        ))}
      </div>
      {tab === 'documents' && <DocumentsTab dealId={id} canEdit={canEdit} />}
      {tab === 'checklist' && <ChecklistTab dealId={id} canEdit={canEdit} />}
      {tab === 'liabilities' && <LiabilitiesTab dealId={id} canEdit={canEdit} />}
      {tab === 'activity' && <ActivityTable url={`/audit/deal/${id}`} />}

      {teamOpen && (
        <Modal title="Edit team" onClose={() => setTeamOpen(false)}>
          <div className="form">
            <div style={{ maxHeight: 280, overflowY: 'auto' }}>
              {users.map((u) => (
                <label key={u._id} style={{ display: 'flex', gap: 8, alignItems: 'center', padding: '6px 0' }}>
                  <input type="checkbox" style={{ width: 'auto' }} checked={sel.includes(u._id)} onChange={() => toggle(u._id)} />
                  {u.name} ({u.email})
                </label>
              ))}
            </div>
            <ErrorText msg={teamErr} />
            <button className="btn primary" onClick={saveTeam} disabled={saving}>{saving ? 'Saving…' : 'Save team'}</button>
          </div>
        </Modal>
      )}
    </>
  );
}
