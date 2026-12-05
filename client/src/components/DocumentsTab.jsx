import { Fragment, useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { ErrorText, fmtDate, fmtMoney } from './ui';

const CATEGORIES = ['Income Tax Return', 'GST Return', 'TDS', 'Audit Report', 'Tax Notice', 'Assessment Order', 'Transfer Pricing', 'Other'];
const TAX = ['Income Tax', 'GST', 'TDS', 'Transfer Pricing', 'Customs', 'Other'];
const SEV = ['Low', 'Medium', 'High'];

function Analysis({ dealId, doc, canEdit, onRerun, busy }) {
  const a = doc.analysis;
  const s = a.suggestion;
  const [f, setF] = useState({
    title: s?.title || '', taxType: s?.taxType || 'Other', assessmentYear: s?.assessmentYear || '',
    amount: s?.amount ?? '', severity: s?.severity || 'Medium',
  });
  const [added, setAdded] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const add = async (e) => {
    e.preventDefault(); setErr('');
    if (!(Number(f.amount) > 0)) return setErr('Enter the liability amount first');
    try {
      await api.post(`/deals/${dealId}/liabilities`, { ...f, amount: Number(f.amount), description: `Suggested from document "${doc.originalName}"` });
      setAdded(true);
    } catch (ex) { setErr(errMsg(ex)); }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10, padding: '6px 0' }}>
      <div className="row-between">
        <b>Document analysis</b>
        {canEdit && <button className="btn ghost" onClick={onRerun} disabled={busy}>{busy ? 'Analysing…' : 'Run again'}</button>}
      </div>
      {a.status === 'no_text' ? <p className="muted">{a.message}</p> : (
        <>
          <p><b>{a.docType}</b> · Tax: {a.taxType} · Years: {a.years.length ? a.years.join(', ') : 'not found'} · Read by: {a.method === 'ocr' ? 'OCR' : 'PDF text'}</p>
          <p className="muted">Amounts found: {a.amounts.length ? a.amounts.map(fmtMoney).join(', ') : 'none'}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {a.flags.length === 0 && <span className="muted">No risk keywords found.</span>}
            {a.flags.map((fl) => <span key={fl.label} className={`badge b-${fl.severity.toLowerCase()}`}>{fl.label}</span>)}
          </div>
          {a.aiSummary && <p><b>AI summary:</b> {a.aiSummary}</p>}
          {a.aiError && <p className="muted small">AI summary unavailable: {a.aiError}</p>}
          {s && (
            <form className="inline-form" onSubmit={add}>
              <input value={f.title} onChange={set('title')} placeholder="Issue" required />
              <select value={f.taxType} onChange={set('taxType')}>{TAX.map((t) => <option key={t}>{t}</option>)}</select>
              <input value={f.assessmentYear} onChange={set('assessmentYear')} placeholder="Year" style={{ maxWidth: 120 }} />
              <input type="number" min="0" value={f.amount} onChange={set('amount')} placeholder="Amount" style={{ maxWidth: 140 }} />
              <select value={f.severity} onChange={set('severity')}>{SEV.map((v) => <option key={v}>{v}</option>)}</select>
              <button className="btn primary" disabled={added || !canEdit}>{added ? 'Added' : 'Add to liability register'}</button>
            </form>
          )}
          {s && s.amount == null && <p className="muted small">The amount could not be read reliably. Please enter it from the document.</p>}
          {added && <p className="muted small">Added. See the Liabilities tab.</p>}
          <ErrorText msg={err} />
        </>
      )}
      <p className="muted small">Automatic analysis. Always check the original document before relying on it.</p>
    </div>
  );
}

export default function DocumentsTab({ dealId, canEdit }) {
  const [docs, setDocs] = useState(null);
  const [file, setFile] = useState(null);
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [taxYear, setTaxYear] = useState('');
  const [filter, setFilter] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(null);
  const [open, setOpen] = useState(null);

  const load = () =>
    api.get(`/deals/${dealId}/documents`, { params: filter ? { category: filter } : {} })
      .then((r) => setDocs(r.data)).catch((e) => setErr(errMsg(e)));
  useEffect(() => { load(); }, [filter]);

  const upload = async (e) => {
    e.preventDefault();
    if (!file) return setErr('Choose a file to upload');
    const fd = new FormData();
    fd.append('category', category);
    fd.append('taxYear', taxYear);
    fd.append('file', file);
    try {
      await api.post(`/deals/${dealId}/documents`, fd);
      setFile(null); setTaxYear(''); setErr(''); e.target.reset(); load();
    } catch (ex) { setErr(errMsg(ex)); }
  };

  const download = async (d) => {
    try {
      const r = await api.get(`/deals/${dealId}/documents/${d._id}/download`, { responseType: 'blob' });
      const url = URL.createObjectURL(r.data);
      const a = document.createElement('a');
      a.href = url; a.download = d.originalName; a.click();
      URL.revokeObjectURL(url);
    } catch (ex) { setErr('Could not download this file. It may be an older upload, please upload it again.'); }
  };

  const remove = async (d) => {
    if (!window.confirm(`Delete ${d.originalName}?`)) return;
    try { await api.delete(`/deals/${dealId}/documents/${d._id}`); load(); } catch (ex) { setErr(errMsg(ex)); }
  };

  const analyse = async (d) => {
    setBusy(d._id); setErr('');
    try {
      const r = await api.post(`/deals/${dealId}/documents/${d._id}/analyze`);
      setDocs((list) => list.map((x) => (x._id === d._id ? { ...x, analysis: r.data.analysis } : x)));
      setOpen(d._id);
    } catch (ex) { setErr(errMsg(ex)); } finally { setBusy(null); }
  };

  return (
    <section>
      {canEdit && (
        <form className="card inline-form" onSubmit={upload}>
          <input type="file" onChange={(e) => setFile(e.target.files[0])} />
          <select value={category} onChange={(e) => setCategory(e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          <input placeholder="Tax year, e.g. FY 2022-23" value={taxYear} onChange={(e) => setTaxYear(e.target.value)} />
          <button className="btn primary">Upload document</button>
        </form>
      )}
      <ErrorText msg={err} />
      <div className="toolbar">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>File</th><th>Category</th><th>Tax year</th><th>Size</th><th>Uploaded</th><th></th></tr></thead>
          <tbody>
            {docs?.map((d) => (
              <Fragment key={d._id}>
                <tr>
                  <td>{d.originalName}</td><td>{d.category}</td><td>{d.taxYear || '—'}</td>
                  <td>{Math.max(1, Math.round(d.size / 1024))} KB</td>
                  <td>{fmtDate(d.createdAt)} by {d.uploadedBy?.name}</td>
                  <td className="actions">
                    {d.analysis
                      ? <button className="btn ghost" onClick={() => setOpen(open === d._id ? null : d._id)}>{open === d._id ? 'Hide analysis' : 'View analysis'}</button>
                      : canEdit && <button className="btn ghost" disabled={busy === d._id} onClick={() => analyse(d)}>{busy === d._id ? 'Analysing…' : 'Analyse'}</button>}
                    <button className="btn ghost" onClick={() => download(d)}>Download</button>
                    {canEdit && <button className="btn ghost red" onClick={() => remove(d)}>Delete</button>}
                  </td>
                </tr>
                {open === d._id && d.analysis && (
                  <tr><td colSpan={6} style={{ background: '#f3f4f6' }}>
                    <Analysis key={d.analysis.analyzedAt} dealId={dealId} doc={d} canEdit={canEdit} busy={busy === d._id} onRerun={() => analyse(d)} />
                  </td></tr>
                )}
              </Fragment>
            ))}
          </tbody>
        </table>
        {docs && docs.length === 0 && <p className="muted pad">No documents yet. Upload the target's returns, notices and audit reports here.</p>}
      </div>
    </section>
  );
}
