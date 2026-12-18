import { useState } from 'react';
import GoogleButton from '../components/GoogleButton';
import { ArrowLeft, BookOpenCheck, BrainCircuit, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { ThemeToggle } from '../components/ThemeToggle';
import { useAuth } from '../context/AuthContext';

const googleClientConfigured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { googleLogin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRedirect = searchParams.get('redirect') || '/app';
  const redirect = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//')
    ? requestedRedirect
    : '/app';

  async function handleGoogleSuccess(response) {
    setError('');
    setSubmitting(true);
    try {
      await googleLogin(response.credential);
      navigate(redirect, { replace: true });
    } catch (submitError) {
      setError(submitError.message || 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-page">
      <title>{isRegister ? 'Create your workspace' : 'Welcome back'} — LectNotes</title><meta name="robots" content="noindex, nofollow" />
      <div className="auth-left">
        <header className="auth-header"><Brand /><div className="auth-header-actions"><ThemeToggle /><Link to="/" className="back-home"><ArrowLeft size={15} /> Back to home</Link></div></header>
        <div className="auth-content">
          <div className="eyebrow">{isRegister ? 'A BETTER STUDY HABIT STARTS HERE' : 'YOUR STUDY SPACE AWAITS'}</div>
          <h1>{isRegister ? <>Make every<br /><em>lecture count.</em></> : <>Good to see<br /><em>you again.</em></>}</h1>
          <p className="auth-lede">{isRegister ? 'Create your workspace and turn your next classroom recording into notes worth revisiting.' : 'Pick up where you left off. Your lectures and study material are right where you left them.'}</p>
          <div className="auth-form">
            <div className="verified-email-note"><ShieldCheck size={18} /><div><strong>Verified email required</strong><span>Continue with Google. LectNotes only accepts accounts where Google confirms control of the email address.</span></div></div>
            {error && <div className="form-error" role="alert">{error}</div>}
            {googleClientConfigured && !submitting && <GoogleButton
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google sign-in failed. Please try again.')}
              text={isRegister ? 'signup_with' : 'signin_with'}
              shape="rectangular"
              theme="outline"
            />}
            {googleClientConfigured && submitting && <p className="auth-provider-message" role="status">Verifying your Google email…</p>}
            {!googleClientConfigured && <p className="auth-provider-message" role="status">Verified Google sign-in is not configured right now. Please try again later.</p>}
            <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to LectNotes?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link></p>
          </div>
          <p className="auth-legal">Password sign-up is disabled. Sign in with a Google account that has a verified email address.</p>
        </div>
        <footer className="auth-footer"><span>© {new Date().getFullYear()} LECTNOTES</span><span>MADE FOR BETTER RECALL</span></footer>
      </div>
      <aside className="auth-right">
        <div className="auth-art-grid" />
        <div className="auth-art-label">A STUDY SYSTEM THAT MAKES SENSE</div>
        <div className="auth-art-content"><div className="auth-art-icon"><Sparkles size={22} /></div><h2>Listen once.<br /><em>Learn it well.</em></h2><p>Good learning is not about writing everything down. It is about knowing what matters — and being able to recall it when it counts.</p><div className="auth-benefits"><span><BookOpenCheck size={16} /> Structured notes</span><span><BrainCircuit size={16} /> Active recall tools</span><span><Sparkles size={16} /> AI-assisted summaries</span></div></div>
        <div className="auth-art-footer"><span>01 / LISTEN</span><span>02 / UNDERSTAND</span><span>03 / RECALL</span></div>
      </aside>
    </div>
  );
}
