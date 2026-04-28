/**
 * App.jsx — Root component and client-side routing.
 *
 * Routes:
 *   /               → Home (event listing) — protected
 *   /book/:eventId  → SeatMap — protected
 *   /login          → AuthPage (login/signup)
 */

import { useEffect, useState }                                        from 'react';
import { BrowserRouter, Routes, Route, Link, useNavigate, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth }                                      from './context/AuthContext';
import Home     from './components/Home';
import SeatMap  from './components/SeatMap';
import AuthPage from './components/AuthPage';

/* ── Inline SVG Ticket Logo ─────────────────────────────────── */
function TicketIcon() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
      <rect x="2" y="8" width="24" height="12" rx="3"
        fill="#4ECDC4" stroke="#1A1A2E" strokeWidth="2" strokeLinejoin="round" />
      <line x1="10" y1="8" x2="10" y2="20"
        stroke="#1A1A2E" strokeWidth="1.5" strokeDasharray="2 2" />
      <circle cx="19" cy="14" r="2.5" fill="#FFE66D" stroke="#1A1A2E" strokeWidth="1.5" />
    </svg>
  );
}

/* ── Navbar (scroll-aware, auth-aware) ──────────────────────── */
function Navbar() {
  const [scrolled, setScrolled]   = useState(false);
  const { user, logout, loading } = useAuth();
  const navigate                  = useNavigate();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className={`navbar ${scrolled ? 'scrolled' : ''}`} role="navigation" aria-label="Main navigation">
      <Link to={user ? '/' : '/login'} className="navbar-logo">
        <span className="bounce-gentle" style={{ display: 'inline-flex' }}>
          <TicketIcon />
        </span>
        <span style={{ letterSpacing: '-0.3px' }}>SeatBook</span>
      </Link>

      <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
        {!loading && user ? (
          <>
            <span style={{
              background: '#4ECDC4',
              border: '1.5px solid #1A1A2E',
              borderRadius: '999px',
              padding: '3px 12px',
              fontSize: '12px',
              fontWeight: 700,
              color: '#1A1A2E',
              fontFamily: 'Nunito, sans-serif',
            }}>
              👤 {user.name.split(' ')[0]}
            </span>
            <Link to="/" className="btn-sticker btn-outline" id="nav-home-btn">
              All Events
            </Link>
            <button
              id="nav-logout-btn"
              className="btn-sticker btn-coral"
              onClick={handleLogout}
              style={{ fontSize: '13px', padding: '6px 14px' }}
            >
              Log Out
            </button>
          </>
        ) : !loading ? (
          <Link to="/login" className="btn-sticker btn-dark" id="nav-login-btn">
            🔑 Log In
          </Link>
        ) : null}
      </div>
    </nav>
  );
}

/* ── Protected Route wrapper ────────────────────────────────── */
function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', padding: '100px 0' }}>
        <div className="doodle-spinner" aria-label="Loading…" />
      </div>
    );
  }

  if (!user) return <Navigate to="/login" replace />;
  return children;
}

/* ── App Root ────────────────────────────────────────────────── */
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Navbar />
        <main style={{ paddingTop: '72px', minHeight: '100vh' }}>
          <Routes>
            <Route path="/login" element={<AuthPage />} />
            <Route path="/" element={<ProtectedRoute><Home /></ProtectedRoute>} />
            <Route path="/book/:eventId" element={<ProtectedRoute><SeatMap /></ProtectedRoute>} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </AuthProvider>
    </BrowserRouter>
  );
}
