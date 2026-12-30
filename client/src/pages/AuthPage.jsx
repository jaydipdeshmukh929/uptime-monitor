import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { errorMessage } from '../api/client';

const features = [
  'Automatic checks every minute',
  'Instant incident tracking',
  'Uptime and response-time charts',
];

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await (isRegister ? register(form) : login({ email: form.email, password: form.password }));
      navigate('/');
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <div className="brand-logo">
          <span className="pulse" /> Uptime Monitor
        </div>
        <h1>Know when your site goes down, before your users do.</h1>
        <ul>
          {features.map((f) => (
            <li key={f}>
              <span className="tick">✓</span> {f}
            </li>
          ))}
        </ul>
      </aside>

      <main className="auth-main">
        <form className="auth-form" onSubmit={submit}>
          <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <p className="auth-sub">
            {isRegister ? 'Start monitoring your websites in minutes.' : 'Log in to see your monitors.'}
          </p>

          {error && <div className="auth-error" role="alert">{error}</div>}

          {isRegister && (
            <label>
              Name
              <input placeholder="Your name" value={form.name} onChange={set('name')} autoComplete="name" required />
            </label>
          )}

          <label>
            Email
            <input type="email" placeholder="you@example.com" value={form.email} onChange={set('email')} autoComplete="email" required />
          </label>

          <label>
            Password
            <div className="password-wrap">
              <input
                type={showPassword ? 'text' : 'password'}
                placeholder={isRegister ? 'At least 8 characters' : 'Your password'}
                value={form.password}
                onChange={set('password')}
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                minLength={isRegister ? 8 : undefined}
                required
              />
              <button type="button" className="toggle" onClick={() => setShowPassword(!showPassword)}>
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>

          <button className="auth-submit" disabled={busy}>
            {busy ? <span className="spinner" /> : isRegister ? 'Create account' : 'Log in'}
          </button>

          <p className="auth-switch">
            {isRegister ? (
              <>Already have an account? <Link to="/login">Log in</Link></>
            ) : (
              <>New here? <Link to="/register">Create an account</Link></>
            )}
          </p>
        </form>
      </main>
    </div>
  );
}