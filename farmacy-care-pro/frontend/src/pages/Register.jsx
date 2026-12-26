import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Pill, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Register() {
  const { registerCashier } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await registerCashier({ name: form.name, email: form.email, password: form.password });
      navigate('/');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create the Cashier account.');
      setBusy(false);
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-blue-50 px-5 py-10">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
        <div className="mb-7 flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white">
            <Pill size={24} />
          </div>
          <div>
            <p className="font-bold text-slate-900">PharmaCare Pro</p>
            <p className="text-sm text-slate-500">Create your team account</p>
          </div>
        </div>

        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Create Cashier account</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Register for cashier access to POS Billing, Sales History, and Reports.
        </p>

        {error && (
          <div role="alert" className="mt-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-4">
          <div>
            <label className="label" htmlFor="cashier-name">Full name</label>
            <input
              id="cashier-name"
              className="input"
              autoComplete="name"
              value={form.name}
              onChange={(event) => setForm({ ...form, name: event.target.value })}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="cashier-email">Email address</label>
            <input
              id="cashier-email"
              type="email"
              className="input"
              autoComplete="email"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="cashier-password">Password</label>
            <div className="relative">
              <input
                id="cashier-password"
                type={showPassword ? 'text' : 'password'}
                className="input pr-12"
                autoComplete="new-password"
                minLength={8}
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                required
              />
              <button
                type="button"
                className="absolute right-3 top-3 text-slate-400 hover:text-slate-700"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="mt-1 text-xs text-slate-500">Use at least 8 characters.</p>
          </div>
          <div>
            <label className="label" htmlFor="cashier-confirm-password">Confirm password</label>
            <input
              id="cashier-confirm-password"
              type={showPassword ? 'text' : 'password'}
              className="input"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(event) => setForm({ ...form, confirmPassword: event.target.value })}
              required
            />
          </div>
          <button className="btn-primary w-full !py-3" disabled={busy}>
            {busy ? 'Creating account…' : 'Create Cashier account'}
          </button>
        </form>

        <p className="mt-5 text-center text-sm text-slate-500">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:text-brand-800">
            Sign in
          </Link>
        </p>

        <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
          <ShieldCheck size={15} className="text-emerald-600" />
          Public registration is limited to the Cashier role
        </div>
      </section>
    </main>
  );
}
