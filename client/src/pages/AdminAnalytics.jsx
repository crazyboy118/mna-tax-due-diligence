import { useEffect, useState } from 'react';
import api, { errMsg } from '../api';
import { ErrorText } from '../components/ui';

export default function AdminAnalytics() {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api.get('/admin-stats').then((r) => setData(r.data)).catch((e) => setErr(errMsg(e)));
  }, []);

  if (err) return <ErrorText msg={err} />;
  if (!data) return <p className="muted">Loading analytics…</p>;
  const t = data.totals;

  return (
    <>
      <h2 className="page-title">Analytics</h2>
      <p className="muted">New users, onboarding requests and feedback for the last 14 days (India time).</p>

      <div className="facts card">
        <div><span>Users</span><b>{t.users}</b></div>
        <div><span>Deals</span><b>{t.deals}</b></div>
        <div><span>Onboarding requests</span><b>{t.requests}</b></div>
        <div><span>Average rating</span><b>{t.avgRating ?? 'No feedback yet'}</b></div>
      </div>

      <h3>Daily report</h3>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>Date</th><th>New users</th><th>Onboarding requests</th><th>Feedback</th></tr></thead>
          <tbody>
            {[...data.daily].reverse().map((d) => (
              <tr key={d.date}><td>{d.date}</td><td>{d.users}</td><td>{d.requests}</td><td>{d.feedback}</td></tr>
            ))}
          </tbody>
        </table>
      </div>

      <h3>Recent feedback</h3>
      <div className="card table-wrap">
        <table>
          <thead><tr><th>When</th><th>Rating</th><th>Type</th><th>Message</th><th>From</th></tr></thead>
          <tbody>
            {data.recentFeedback.map((f) => (
              <tr key={f._id}>
                <td>{new Date(f.createdAt).toLocaleString('en-IN')}</td>
                <td>{f.rating}/5</td>
                <td>{f.category}</td>
                <td>{f.message || '-'}</td>
                <td>{f.user?.name || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {data.recentFeedback.length === 0 && <p className="muted pad">No feedback yet.</p>}
      </div>
    </>
  );
}
