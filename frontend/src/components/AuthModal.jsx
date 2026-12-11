import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function AuthModal({ initialMode = 'login', isOpen, onClose }) {
  const { login, register } = useAuth();
  const [mode, setMode] = useState(initialMode);
  const [form, setForm] = useState({
    username: '',
    email: '',
    full_name: '',
    password: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setMode(initialMode);
    setError('');
  }, [initialMode, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (mode === 'login') {
        const identifier = form.username.trim();
        const payload = identifier.includes('@')
          ? { email: identifier, password: form.password }
          : { username: identifier, password: form.password };
        await login(payload);
      } else {
        await register({
          username: form.username.trim(),
          email: form.email.trim(),
          full_name: form.full_name.trim(),
          password: form.password,
        });
      }
      onClose();
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickDemo = async (username, password) => {
    setError('');
    setSubmitting(true);
    try {
      await login({ username, password });
      onClose();
    } catch (err) {
      setError(err.message || 'Demo login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-primary-text/50 backdrop-blur-sm flex items-center justify-center p-gutter-md"
    >
      <div className="bg-pure-white border border-subtle-green-grey rounded-xl max-w-md w-full p-gutter-lg sm:p-gutter-xl shadow-xl flex flex-col gap-gutter-md">
        <div className="flex items-start justify-between">
          <div>
            <span className="font-label text-label-sm text-deep-forest-green uppercase tracking-wider">
              evently. Account
            </span>
            <h2 id="auth-modal-title" className="font-headline text-headline-sm text-primary-text">
              {mode === 'login' ? 'Welcome back' : 'Create your account'}
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close authentication modal"
            onClick={onClose}
            className="p-gutter-xs rounded-full border border-subtle-green-grey text-secondary-text hover:bg-soft-mint"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <div className="grid grid-cols-2 bg-warm-ivory border border-subtle-green-grey rounded-full p-1">
          <button
            type="button"
            onClick={() => {
              setMode('login');
              setError('');
            }}
            className={`rounded-full py-gutter-xs font-label text-label-md transition-colors ${
              mode === 'login'
                ? 'bg-deep-forest-green text-on-deep-forest-green'
                : 'text-secondary-text hover:text-primary-text'
            }`}
          >
            Log In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register');
              setError('');
            }}
            className={`rounded-full py-gutter-xs font-label text-label-md transition-colors ${
              mode === 'register'
                ? 'bg-deep-forest-green text-on-deep-forest-green'
                : 'text-secondary-text hover:text-primary-text'
            }`}
          >
            Register
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">
              {mode === 'login' ? 'Username or Email' : 'Username *'}
            </span>
            <input
              required
              value={form.username}
              onChange={(e) => setForm({ ...form, username: e.target.value })}
              placeholder={mode === 'login' ? 'ananya or ananya@evently.in' : 'ananya_d'}
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm focus:border-deep-forest-green focus:bg-pure-white"
            />
          </label>

          {mode === 'register' && (
            <>
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-secondary-text">Email *</span>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="ananya@evently.in"
                  className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm focus:border-deep-forest-green focus:bg-pure-white"
                />
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-label text-label-sm text-secondary-text">Full Name</span>
                <input
                  value={form.full_name}
                  onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  placeholder="Ananya Deshmukh"
                  className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm focus:border-deep-forest-green focus:bg-pure-white"
                />
              </label>
            </>
          )}

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text">Password *</span>
            <input
              required
              type="password"
              minLength={6}
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Minimum 6 characters"
              className="rounded-md border border-subtle-green-grey bg-warm-ivory px-gutter-md py-gutter-sm text-body-sm focus:border-deep-forest-green focus:bg-pure-white"
            />
          </label>

          {error && (
            <p role="alert" className="text-body-sm font-label text-light-error bg-red-50 border border-red-200 rounded-md px-gutter-md py-gutter-sm">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-full bg-deep-forest-green text-on-deep-forest-green py-gutter-sm font-label text-label-lg hover:bg-dark-green disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="pt-gutter-sm border-t border-subtle-green-grey flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-secondary-text text-center">
              Quick Demo Access
            </span>
            <div className="grid grid-cols-2 gap-gutter-sm">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('ananya', 'Customer@123')}
                className="rounded-full border border-subtle-green-grey bg-soft-mint py-gutter-xs px-gutter-sm font-label text-label-sm text-deep-forest-green hover:bg-vibrant-lime/40"
              >
                Customer Demo
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleQuickDemo('admin', 'Admin@123')}
                className="rounded-full border border-subtle-green-grey bg-soft-mint py-gutter-xs px-gutter-sm font-label text-label-sm text-deep-forest-green hover:bg-vibrant-lime/40"
              >
                Admin Demo
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
