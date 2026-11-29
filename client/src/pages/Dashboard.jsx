import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api, { errMsg } from '../api';
import { fmtMoney, fmtDate, Badge, ErrorText } from '../components/ui';

const SEV = ['High', 'Medium', 'Low'];
const short = (n) =>
  n >= 10000000 ? `₹${(n / 10000000).toFixed(1)}Cr` : n >= 100000 ? `₹${(n / 100000).toFixed(1)}L` : `₹${n.toLocaleString('en-IN')}`;

function ExposureChart({ data, labelKey, horizontal, label }) {
  if (!data.length) return <p className="muted">No open liabilities to chart yet.</p>;
  return (
    <div style={{ width: '100%', height: 260 }} role="img" aria-label={label}>
      <ResponsiveContainer>
        <BarChart data={data} layout={horizontal ? 'vertical' : 'horizontal'} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e8ebf0" horizontal={!horizontal} vertical={!!horizontal} />
          {horizontal ? (
            <>
              <XAxis type="number" tickFormatter={short} />
              <YAxis type="category" dataKey={labelKey} width={110} />
            </>
          ) : (
            <>
              <XAxis dataKey={labelKey} />
              <YAxis tickFormatter={short} width={64} />
            </>
          )}
          <Tooltip formatter={(v) => fmtMoney(v)} cursor={{ fill: '#eef1f5' }} />
          <Bar dataKey="amount" fill="#0e7c7b" radius={[4, 4, 4, 4]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function Dashboard() {
  const [s, setS] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api.get('/dashboard').then((r) => setS(r.data)).catch((e) => setErr(errMsg(e))); }, []);

  if (err) return <ErrorText msg={err} />;
  if (!s) return <p className="muted">Loading dashboard…</p>;

  const maxCount = Math.max(1, ...s.riskBreakdown.map((r) => r.count));
  const get = (sev) => s.riskBreakdown.find((r) => r._id === sev) || { count: 0, amount: 0 };

  return (
    <>
      <h2 className="page-title">Dashboard</h2>
      <section className="hero">
        <div>
          <span className="muted">Open tax exposure across your deals</span>
          <div className="exposure">{fmtMoney(s.totalExposure)}</div>
          <span className="muted">{s.openLiabilities} unresolved liabilities</span>
        </div>
        <div className="mini">
          <div><b>{s.totalDeals}</b><span>Deals</span></div>
          <div><b>{s.checklistProgress}%</b><span>Checklist done</span></div>
        </div>
      </section>

      <div className="grid2">
        <section className="card">
          <h3>Risk by severity</h3>
          {SEV.map((sev) => (
            <div className="bar-row" key={sev}>
              <span>{sev}</span>
              <div className="bar"><i className={`fill f-${sev.toLowerCase()}`} style={{ width: `${(get(sev).count / maxCount) * 100}%` }} /></div>
              <span className="muted">{get(sev).count} · {fmtMoney(get(sev).amount)}</span>
            </div>
          ))}
        </section>

        <section className="card">
          <h3>Deals by status</h3>
          {Object.keys(s.dealsByStatus).length === 0 && <p className="muted">No deals yet. <Link to="/deals">Create your first deal</Link>.</p>}
          {Object.entries(s.dealsByStatus).map(([k, v]) => (
            <div className="row-between" key={k}><Badge value={k} /><b>{v}</b></div>
          ))}
        </section>
      </div>

      <div className="grid2">
        <section className="card">
          <h3>Exposure by tax type</h3>
          <ExposureChart data={s.exposureByTaxType} labelKey="taxType" horizontal label="Open exposure by tax type" />
        </section>
        <section className="card">
          <h3>Exposure by assessment year</h3>
          <ExposureChart data={s.exposureByYear} labelKey="year" label="Open exposure by assessment year" />
        </section>
      </div>

      <section className="card">
        <h3>Upcoming deadlines</h3>
        {s.upcomingDeadlines.length === 0 && <p className="muted">No upcoming deadlines.</p>}
        {s.upcomingDeadlines.map((d) => (
          <div className="row-between" key={d._id}>
            <Link to={`/deals/${d._id}`}>{d.name}<span className="muted"> · {d.targetCompany}</span></Link>
            <span>{fmtDate(d.deadline)}</span>
          </div>
        ))}
      </section>
    </>
  );
}
