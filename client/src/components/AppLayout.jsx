import { useEffect } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BookOpen, ChevronDown, CircleHelp, LayoutDashboard, LogOut, Plus, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { Brand } from './Brand';
import { ThemeToggle } from './ThemeToggle';

export function AppLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e) => {
      if (e.key.toLowerCase() === 'n' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.target.closest('input, textarea, select')) navigate('/app?new=1');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  async function handleLogout() {
    try { await logout(); } finally { navigate('/'); }
  }

  return (
    <div className="app-frame">
      <aside className="sidebar">
        <div className="sidebar-top">
          <Brand />
          <div className="sidebar-caption">YOUR STUDY SPACE</div>
          <nav className="side-nav" aria-label="Main navigation">
            <NavLink to="/app" end className={({ isActive }) => `side-link ${isActive ? 'active' : ''}`}>
              <LayoutDashboard size={17} strokeWidth={1.8} /> Overview
            </NavLink>
            <NavLink to="/app#library" className="side-link" onClick={(event) => {
              if (window.location.pathname === '/app') {
                event.preventDefault();
                document.getElementById('library')?.scrollIntoView({ behavior: 'smooth' });
              }
            }}>
              <BookOpen size={17} strokeWidth={1.8} /> My lectures
            </NavLink>
          </nav>
          <div className="sidebar-divider" />
          <div className="sidebar-caption">CREATE</div>
          <button className="side-link side-create" onClick={() => navigate('/app?new=1')}>
            <span className="create-icon"><Plus size={14} /></span> New lecture
            <span className="shortcut">N</span>
          </button>
        </div>
        <div className="sidebar-bottom">
          <div className="sidebar-tip">
            <span className="tip-icon"><Sparkles size={15} /></span>
            <div><strong>Learn a little better.</strong><p>Small notes. Big recall.</p></div>
          </div>
          <ThemeToggle showLabel />
          <div className="profile-row">
            <div className="avatar">{user?.name?.slice(0, 1)?.toUpperCase() || 'L'}</div>
            <div className="profile-copy"><strong>{user?.name}</strong><span>{user?.email}</span></div>
            <button className="icon-button logout-button" title="Sign out" aria-label="Sign out" onClick={handleLogout}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
      <main className="app-main">
        <header className="mobile-app-header"><Brand /><div className="mobile-header-actions"><ThemeToggle /><button className="mobile-logout" onClick={handleLogout}><LogOut size={17} /> Sign out</button></div></header>
        <div className="app-content">{children}</div>
        <footer className="app-footer"><span>LECTNOTES / YOUR PERSONAL STUDY WORKSPACE</span><a href="mailto:hello@lectnote.app"><CircleHelp size={13} /> Need help?</a></footer>
      </main>
    </div>
  );
}
