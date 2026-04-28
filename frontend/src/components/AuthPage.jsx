/**
 * AuthPage.jsx — Login / Sign-up Page
 *
 * A single page with a tab toggle between Login and Sign-up.
 * Styled to match the full doodle aesthetic from theme.txt.
 */

import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5000';

/* ── Doodle Ticket SVG hero illustration ─────────────────── */
function HeroIllustration() {
  return (
    <svg width="180" height="160" viewBox="0 0 180 160" fill="none" aria-hidden="true">
      <rect x="10" y="40" width="160" height="90" rx="10"
        fill="#FFFFFF" stroke="#1A1A2E" strokeWidth="2.5" strokeLinejoin="round" />
      <line x1="50" y1="40" x2="50" y2="130"
        stroke="#1A1A2E" strokeWidth="2" strokeDasharray="4 4" />
      <circle cx="30" cy="85" r="14" fill="#4ECDC4" stroke="#1A1A2E" strokeWidth="2" />
      <path d="M30 76 L32.5 83 L40 83 L34 87.5 L36.5 95 L30 90.5 L23.5 95 L26 87.5 L20 83 L27.5 83 Z"
        fill="#FFE66D" stroke="#1A1A2E" strokeWidth="1" strokeLinejoin="round" />
      <rect x="66" y="60" width="80" height="8" rx="4" fill="#FDFAF4" stroke="#1A1A2E" strokeWidth="1.5" />
      <rect x="66" y="76" width="55" height="6" rx="3" fill="#FDFAF4" stroke="#1A1A2E" strokeWidth="1.5" />
      <rect x="66" y="98" width="40" height="6" rx="3" fill="#FFE66D" stroke="#1A1A2E" strokeWidth="1.5" />
      {[0, 5, 8, 13, 16, 21].map((x, i) => (
        <rect key={i} x={110 + x} y={106} width={3} height={16} fill="#1A1A2E" rx="1" />
      ))}
      <circle cx="158" cy="25" r="8" fill="#FF6B6B" stroke="#1A1A2E" strokeWidth="2" />
      <rect x="2" y="115" width="16" height="16" rx="3"
        fill="#FFE66D" stroke="#1A1A2E" strokeWidth="2"
        transform="rotate(-12 10 123)" />
      <path d="M166 50 L168 44 L170 50 L176 52 L170 54 L168 60 L166 54 L160 52 Z"
        fill="#95E1D3" stroke="#1A1A2E" strokeWidth="1.2" strokeLinejoin="round" />
    </svg>
  );
}

/* ── Input Field ─────────────────────────────────────────── */
function Field({ id, label, type, value, onChange, placeholder, error }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
      <label htmlFor={id} style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: '14px', color: '#1A1A2E' }}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={type === 'password' ? 'current-password' : 'off'}
        style={{
          fontFamily: 'Nunito, sans-serif',
          fontSize: '15px',
          padding: '11px 14px',
          border: `2px solid ${error ? '#FF6B6B' : '#1A1A2E'}`,
          borderRadius: '8px',
          background: '#FFFFFF',
          color: '#1A1A2E',
          outline: 'none',
          boxShadow: error ? '3px 3px 0px #FF6B6B' : '3px 3px 0px #1A1A2E',
          transition: 'box-shadow 0.15s ease, border-color 0.15s ease',
          width: '100%',
        }}
        onFocus={e => { e.target.style.boxShadow = '4px 4px 0px #4ECDC4'; e.target.style.borderColor = '#4ECDC4'; }}
        onBlur={e  => { e.target.style.boxShadow = error ? '3px 3px 0px #FF6B6B' : '3px 3px 0px #1A1A2E'; e.target.style.borderColor = error ? '#FF6B6B' : '#1A1A2E'; }}
      />
      {error && <span style={{ fontFamily: 'Nunito, sans-serif', fontSize: '13px', fontWeight: 600, color: '#FF6B6B' }}>{error}</span>}
    </div>
  );
}

/* ── AuthPage Main ───────────────────────────────────────── */
export default function AuthPage() {
  const { login } = useAuth();
  const navigate  = useNavigate();

  const [mode, setMode] = useState('login');

  const [loginEmail,    setLoginEmail]    = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  const [signupName,     setSignupName]     = useState('');
  const [signupEmail,    setSignupEmail]    = useState('');
  const [signupPassword, setSignupPassword] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [apiError,    setApiError]    = useState('');
  const [loading,     setLoading]     = useState(false);

  const clearErrors = () => { setFieldErrors({}); setApiError(''); };

  async function handleLogin(e) {
    e.preventDefault();
    clearErrors();
    const errs = {};
    if (!loginEmail)    errs.loginEmail    = 'Email is required.';
    if (!loginPassword) errs.loginPassword = 'Password is required.';
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }

    setLoading(true);
    try {
      const res  = await fetch(`${API_BASE}/api/auth/login`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setApiError(data.error || 'Login failed.'); return; }
      login(data.token, data.user);
      navigate('/');
    } catch {
      setApiError('❌ Could not reach the server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  async function handleSignup(e) {
    e.preventDefault();
    clearErrors();
    const errs = {};
    if (!signupName)                errs.signupName     = 'Name is required.';
    if (!signupEmail)               errs.signupEmail    = 'Email is required.';
    if (!signupPassword)            errs.signupPassword = 'Password is required.';
    if (signupPassword.length < 6)  errs.signupPassword = 'Min 6 characters.';
    if (Object.keys(errs).length) { setFieldErrors(errs); return; }

    setLoading(true);
    try {
      const res  = await fetch(`${API_BASE}/api/auth/register`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: signupName, email: signupEmail, password: signupPassword }),
      });
      const data = await res.json();
      if (!res.ok) { setApiError(data.error || 'Registration failed.'); return; }
      login(data.token, data.user);
      navigate('/');
    } catch {
      setApiError('❌ Could not reach the server. Is the backend running?');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 'clamp(80px,10vw,120px) 24px 40px' }}>
      <div style={{ width: '100%', maxWidth: '440px' }}>

        {/* Hero */}
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ display: 'inline-flex', transform: 'rotate(-2deg)', marginBottom: '16px' }}>
            <HeroIllustration />
          </div>
          <h1 style={{ fontFamily: 'Nunito, sans-serif', fontWeight: 900, fontSize: 'clamp(28px, 5vw, 36px)', color: '#1A1A2E', lineHeight: 1.1, marginBottom: '8px' }}>
            {mode === 'login' ? 'Welcome back 👋' : 'Grab your seat ✨'}
          </h1>
          <p style={{ fontFamily: 'Nunito, sans-serif', fontSize: '15px', color: 'rgba(26,26,46,0.6)' }}>
            {mode === 'login' ? 'Log in to book and manage your seats.' : 'Create an account — it takes 10 seconds.'}
          </p>
        </div>

        {/* Card */}
        <div style={{ background: '#FFFFFF', border: '2.5px solid #1A1A2E', borderRadius: '16px', boxShadow: '6px 6px 0px #1A1A2E', padding: '36px 32px', position: 'relative' }}>
          <div className="corner-tag" style={{ top: '12px', bottom: 'auto', right: '12px' }}>
            {mode === 'login' ? 'login' : 'sign up'}
          </div>

          {/* Tab toggle */}
          <div style={{ display: 'flex', marginBottom: '28px', border: '2px solid #1A1A2E', borderRadius: '8px', overflow: 'hidden' }}>
            {['login', 'signup'].map(tab => (
              <button
                key={tab}
                id={`auth-tab-${tab}`}
                onClick={() => { setMode(tab); clearErrors(); }}
                style={{
                  flex: 1, padding: '10px',
                  fontFamily: 'Nunito, sans-serif', fontWeight: 700, fontSize: '14px',
                  border: 'none', cursor: 'pointer',
                  background: mode === tab ? '#1A1A2E' : 'transparent',
                  color:      mode === tab ? '#FDFAF4'  : '#1A1A2E',
                  transition: 'background 0.15s ease, color 0.15s ease',
                  borderRight: tab === 'login' ? '2px solid #1A1A2E' : 'none',
                }}
              >
                {tab === 'login' ? '🔑 Log In' : '✨ Sign Up'}
              </button>
            ))}
          </div>

          {apiError && (
            <div className="error-card fade-slide-up" role="alert" style={{ marginBottom: '20px' }}>
              {apiError}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLogin} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <Field id="login-email"    label="Email"    type="email"    value={loginEmail}    onChange={e => setLoginEmail(e.target.value)}    placeholder="you@example.com" error={fieldErrors.loginEmail} />
              <Field id="login-password" label="Password" type="password" value={loginPassword} onChange={e => setLoginPassword(e.target.value)} placeholder="••••••••"        error={fieldErrors.loginPassword} />
              <button id="login-submit-btn" type="submit" disabled={loading} className="btn-sticker btn-dark"
                style={{ width: '100%', justifyContent: 'center', fontSize: '15px', padding: '13px 18px', marginTop: '4px', opacity: loading ? 0.7 : 1 }}>
                {loading ? '⚙️ Logging in…' : '🔑 Log In'}
              </button>
            </form>
          )}

          {mode === 'signup' && (
            <form onSubmit={handleSignup} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <Field id="signup-name"     label="Full Name" type="text"     value={signupName}     onChange={e => setSignupName(e.target.value)}     placeholder="Ada Lovelace"     error={fieldErrors.signupName} />
              <Field id="signup-email"    label="Email"     type="email"    value={signupEmail}    onChange={e => setSignupEmail(e.target.value)}    placeholder="you@example.com"  error={fieldErrors.signupEmail} />
              <Field id="signup-password" label="Password"  type="password" value={signupPassword} onChange={e => setSignupPassword(e.target.value)} placeholder="Min 6 characters" error={fieldErrors.signupPassword} />
              <button id="signup-submit-btn" type="submit" disabled={loading} className="btn-sticker btn-teal"
                style={{ width: '100%', justifyContent: 'center', fontSize: '15px', padding: '13px 18px', marginTop: '4px', opacity: loading ? 0.7 : 1 }}>
                {loading ? '⚙️ Creating account…' : '✨ Create Account'}
              </button>
            </form>
          )}
        </div>

        {/* Switch mode */}
        <p style={{ textAlign: 'center', marginTop: '20px', fontFamily: 'Nunito, sans-serif', fontSize: '14px', color: 'rgba(26,26,46,0.6)' }}>
          {mode === 'login'
            ? <>Don't have an account?{' '}<button onClick={() => { setMode('signup'); clearErrors(); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4ECDC4', fontWeight: 700, fontSize: '14px', fontFamily: 'Nunito, sans-serif', textDecoration: 'underline' }}>Sign up free</button></>
            : <>Already have an account?{' '}<button onClick={() => { setMode('login'); clearErrors(); }} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#4ECDC4', fontWeight: 700, fontSize: '14px', fontFamily: 'Nunito, sans-serif', textDecoration: 'underline' }}>Log in</button></>
          }
        </p>

        <div style={{ textAlign: 'center', marginTop: '16px' }}>
          <Link to="/" style={{ fontFamily: 'JetBrains Mono, monospace', fontSize: '12px', color: 'rgba(26,26,46,0.4)', textDecoration: 'none' }}>
            ← back to events
          </Link>
        </div>
      </div>
    </div>
  );
}
