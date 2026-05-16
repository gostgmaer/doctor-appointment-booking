'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      await register(form);
      setMessage('Account created. You can sign in after EasyDev Auth finishes your verification flow.');
      setTimeout(() => router.push('/login'), 1600);
    } catch (registerError) {
      setError(registerError instanceof Error ? registerError.message : 'Registration failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-shell">
      <div className="card auth-card">
        <p className="eyebrow">Doctor Onboarding</p>
        <h1>Create your clinic workspace</h1>
        <p className="muted">Register once with EasyDev Auth, then configure your clinic and booking link.</p>

        <form className="form-grid" onSubmit={handleSubmit}>
          <label className="field">
            <span>First name</span>
            <input value={form.firstName} onChange={(event) => setForm({ ...form, firstName: event.target.value })} required />
          </label>
          <label className="field">
            <span>Last name</span>
            <input value={form.lastName} onChange={(event) => setForm({ ...form, lastName: event.target.value })} required />
          </label>
          <label className="field">
            <span>Email</span>
            <input type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} required />
          </label>
          <label className="field">
            <span>Phone</span>
            <input value={form.phone} onChange={(event) => setForm({ ...form, phone: event.target.value })} required />
          </label>
          <label className="field" style={{ gridColumn: '1 / -1' }}>
            <span>Password</span>
            <input
              type="password"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
            />
          </label>

          {error ? <p className="notice notice--error" style={{ gridColumn: '1 / -1' }}>{error}</p> : null}
          {message ? <p className="notice notice--success" style={{ gridColumn: '1 / -1' }}>{message}</p> : null}

          <div className="actions-inline" style={{ gridColumn: '1 / -1' }}>
            <button type="submit" className="button" disabled={busy}>
              {busy ? 'Creating account...' : 'Create doctor account'}
            </button>
            <Link href="/login" className="button button--ghost">
              Back to login
            </Link>
          </div>
        </form>
      </div>
    </main>
  );
}