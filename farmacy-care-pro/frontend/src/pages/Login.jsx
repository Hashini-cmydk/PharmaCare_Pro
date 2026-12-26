import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Pill, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  const branchId = params.get('branchId');
  const [email, setEmail] = useState(branchId ? location.state?.username || '' : '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      const loggedInUser = await login(email, password, branchId);
      nav(
        loggedInUser.role === 'BRANCH'
          ? '/inventory'
          : '/',
      );
    } catch (x) {
      setErr(x.response?.data?.message || 'Login failed. Check your credentials and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-brand-900 px-14 py-16 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-32 -top-32 h-96 w-96 rounded-full border border-white/10" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/20">
            <Pill size={25} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">PharmaCare Pro</h1>
            <p className="text-sm text-blue-200">Pharmacy operations, made clear.</p>
          </div>
        </div>
        <div className="relative max-w-xl">
          <p className="mb-4 text-sm font-semibold uppercase tracking-[0.2em] text-cyan-200">
            One system. Every branch.
          </p>
          <h2 className="text-5xl font-bold leading-tight">
            Care for your business, with confidence.
          </h2>
          <p className="mt-6 max-w-lg text-lg leading-8 text-blue-100/80">
            Keep inventory, point-of-sale billing, branch operations, and reporting in sync.
          </p>
        </div>
        <p className="relative text-xs text-blue-200/70">
          Secure access for your pharmacy team
        </p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Pill />
            </div>
            <div>
              <div className="font-bold text-slate-900">PharmaCare Pro</div>
              <div className="text-sm text-slate-500">Pharmacy management</div>
            </div>
          </div>

          <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xl shadow-slate-200/60 sm:p-9">
            <div className="mb-7">
              <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
                <Pill size={24} />
              </div>
              <h2 className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h2>
              <p className="mt-2 text-sm text-slate-500">
                {branchId
                  ? `Sign in to ${location.state?.branchName || 'your branch'}`
                  : 'Sign in to continue to PharmaCare Pro'}
              </p>
            </div>

            {err && (
              <div role="alert" className="mb-5 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                {err}
              </div>
            )}

            <form onSubmit={submit} className="space-y-5">
              <div>
                <label className="label" htmlFor="login-identifier">
                  {branchId ? 'Branch username' : 'Email or username'}
                </label>
                <input
                  id="login-identifier"
                  className="input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  type="text"
                  autoComplete="username"
                  placeholder={branchId ? 'Enter your branch username' : 'you@pharmacy.com'}
                  required
                />
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="label mb-0" htmlFor="login-password">Password</label>
                  <button
                    type="button"
                    className="text-sm font-medium text-brand-700 hover:text-brand-800"
                    onClick={() => setShowForgotHelp((visible) => !visible)}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="login-password"
                    className="input pr-12"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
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
              </div>

              {showForgotHelp && (
                <div className="rounded-xl border border-blue-100 bg-blue-50 p-3 text-sm text-blue-900">
                  Please contact your system Owner to reset your password. Cashier passwords can be
                  reset under Users, and branch passwords under Branch Management. Owners should
                  contact their deployment administrator for account recovery.
                </div>
              )}

              <button className="btn-primary w-full !py-3" disabled={busy}>
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            {!branchId && (
              <p className="mt-6 text-center text-sm text-slate-500">
                Don&apos;t have an account?{' '}
                <Link to="/register" className="font-semibold text-brand-700 hover:text-brand-800">
                  Register here
                </Link>
              </p>
            )}
            <div className="mt-6 flex items-center justify-center gap-2 border-t border-slate-100 pt-5 text-xs text-slate-500">
              <ShieldCheck size={15} className="text-emerald-600" />
              Role-protected access for your pharmacy
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
