import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';
import './notifications.css';

const ago = (d) => {
  const m = Math.round((Date.now() - new Date(d)) / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  return h < 24 ? `${h} h ago` : new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
};

export default function NotificationBell() {
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [data, setData] = useState({ items: [], unread: 0 });

  const load = useCallback(() => api.get('/notifications').then((r) => setData(r.data)).catch(() => {}), []);
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, [load]);

  const openItem = async (n) => {
    setOpen(false);
    if (!n.dynamic && !n.read) { await api.put(`/notifications/${n._id}/read`).catch(() => {}); load(); }
    if (n.link) nav(n.link);
  };
  const readAll = async () => { await api.put('/notifications/read-all').catch(() => {}); load(); };

  return (
    <div className="nb">
      <button className="nb-btn" aria-expanded={open} onClick={() => { setOpen(!open); load(); }}>
        <span>Notifications</span>
        {data.unread > 0 && <span className="nb-count">{data.unread}</span>}
      </button>
      {open && (
        <>
          <div className="nb-back" onClick={() => setOpen(false)} />
          <div className="nb-panel" role="dialog" aria-label="Notifications">
            <div className="nb-head"><b>Notifications</b><button className="link" onClick={readAll}>Mark all read</button></div>
            {data.items.length === 0 && <p className="muted pad">You are all caught up.</p>}
            {data.items.map((n) => (
              <button key={n._id} className={`nb-item ${!n.dynamic && !n.read ? 'unread' : ''}`} onClick={() => openItem(n)}>
                <span>{n.message}</span>
                {!n.dynamic && <small>{ago(n.createdAt)}</small>}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
