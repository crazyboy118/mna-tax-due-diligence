import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';
import { ROLE_LABEL } from './ui';
import NotificationBell from './NotificationBell';
import InstallApp from './InstallApp';
import FeedbackButton from './FeedbackButton';

export default function Layout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="shell">
      <aside className="side">
        <Link to="/" className="brand" title="Go to home page">Tax Diligence<small>M&amp;A deal room</small></Link>
        <nav>
          <NavLink to="/dashboard">Dashboard</NavLink>
          <NavLink to="/deals">Deals</NavLink>
          {user.role === 'admin' && <NavLink to="/onboarding">Onboarding</NavLink>}
          {user.role === 'admin' && <NavLink to="/users">Users</NavLink>}
          {user.role === 'admin' && <NavLink to="/audit">Audit</NavLink>}
          {user.role === 'admin' && <NavLink to="/analytics">Analytics</NavLink>}
        </nav>
        <InstallApp />
        <NotificationBell />
        <FeedbackButton />
        <div className="me">
          <b>{user.name}</b>
          <span>{ROLE_LABEL[user.role]}</span>
          <button onClick={() => { logout(); nav('/login'); }}>Sign out</button>
        </div>
      </aside>
      <main className="main"><Outlet /></main>
    </div>
  );
}
