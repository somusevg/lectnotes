import { useState } from 'react';
import GoogleButton from '../components/GoogleButton';
import { ArrowLeft, ArrowRight, BookOpenCheck, BrainCircuit, Sparkles } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Brand } from '../components/Brand';
import { useAuth } from '../context/AuthContext';
import { Spinner } from '../components/Spinner';

const googleClientConfigured = Boolean(import.meta.env.VITE_GOOGLE_CLIENT_ID);

export function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, register, googleLogin } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedRedirect = searchParams.get('redirect') || '/app';
  const redirect = requestedRedirect.startsWith('/') && !requestedRedirect.startsWith('//')
    ? requestedRedirect
    : '/app';

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) await register({ name, email, password });
      else await login({ email, password });
      navigate(redirect, { replace: true });
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setSubmitting(false);
    }
  }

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
        <header className="auth-header"><Brand /><Link to="/" className="back-home"><ArrowLeft size={15} /> Back to home</Link></header>
        <div className="auth-content">
          <div className="eyebrow">{isRegister ? 'A BETTER STUDY HABIT STARTS HERE' : 'YOUR STUDY SPACE AWAITS'}</div>
          <h1>{isRegister ? <>Make every<br /><em>lecture count.</em></> : <>Good to see<br /><em>you again.</em></>}</h1>
          <p className="auth-lede">{isRegister ? 'Create your workspace and turn your next classroom recording into notes worth revisiting.' : 'Pick up where you left off. Your lectures and study material are right where you left them.'}</p>
          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegister && <label className="field-label">Your name<input autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} placeholder="e.g. Alex Morgan" minLength={2} maxLength={60} required /></label>}
            <label className="field-label">Email address<input type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" required /></label>
            <label className="field-label">Password<input type="password" autoComplete={isRegister ? 'new-password' : 'current-password'} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? 'At least 8 characters' : 'Your password'} minLength={isRegister ? 8 : 1} maxLength={72} required /></label>
            {error && <div className="form-error" role="alert">{error}</div>}
            <button className="button button-dark auth-submit" type="submit" disabled={submitting}>{submitting ? <><Spinner /> Please wait…</> : <>{isRegister ? 'Create your workspace' : 'Sign in to LectNotes'} <ArrowRight size={16} /></>}</button>
            {googleClientConfigured && <div className="auth-divider">or</div>}
            {googleClientConfigured && <GoogleButton
              onSuccess={handleGoogleSuccess}
              onError={() => setError('Google sign-in failed. Please try again.')}
              text={isRegister ? 'signup_with' : 'signin_with'}
              shape="rectangular"
              theme="outline"
            />}
            <p className="auth-switch">{isRegister ? 'Already have an account?' : 'New to LectNotes?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link></p>
          </form>
          <p className="auth-legal">By continuing, you agree to use LectNotes responsibly and only upload recordings you have permission to process.</p>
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
