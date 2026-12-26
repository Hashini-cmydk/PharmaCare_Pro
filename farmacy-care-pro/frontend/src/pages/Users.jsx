import React, { useEffect, useState } from 'react';
import { api } from '../context/AuthContext';
import { KeyRound, Plus, Search, ShieldCheck, Users as UsersIcon, X } from 'lucide-react';

const errorMessage = (error, fallback) => error.response?.data?.message || fallback;

export default function Users() {
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resetUser, setResetUser] = useState(null);
  const [newPassword, setNewPassword] = useState('');

  const loadUsers = async () => {
    try {
      const response = await api.get('/auth/users');
      setUsers(response.data);
      setError('');
    } catch (requestError) {
      setError(errorMessage(requestError, 'Unable to load users.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const visibleUsers = users.filter((user) =>
    [user.name, user.email, user.role, user.branchName]
      .some((value) => String(value || '').toLowerCase().includes(query.trim().toLowerCase())),
  );
  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await api.post('/auth/users', form);
      setForm({ name: '', email: '', password: '' });
      setNotice('Cashier account created.');
      await loadUsers();
    } catch (requestError) {
      setError(errorMessage(requestError, 'Unable to create the account.'));
    } finally {
      setBusy(false);
    }
  };
  const resetPassword = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.put(`/auth/users/${resetUser.id}/password`, { password: newPassword });
      setNotice(`Password updated for ${resetUser.name}.`);
      setResetUser(null);
      setNewPassword('');
    } catch (requestError) {
      setError(errorMessage(requestError, 'Unable to reset the password.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 p-1">
      <div>
        <h2 className="text-3xl font-bold">User Management</h2>
        <p className="text-slate-500">
          Create cashier accounts here. Create and manage branch accounts from Branch Management.
        </p>
      </div>

      {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Total accounts', users.length, UsersIcon, 'text-brand-600'],
          ['Cashiers', users.filter((user) => user.role === 'CASHIER').length, UsersIcon, 'text-amber-600'],
          ['Branch accounts', users.filter((user) => user.role === 'BRANCH').length, ShieldCheck, 'text-emerald-600'],
        ].map(([label, count, Icon, color]) => (
          <div className="card p-4" key={label}>
            <div className="flex items-center justify-between text-slate-500">
              <span>{label}</span>
              <Icon size={18} className={color} />
            </div>
            <div className="mt-3 text-3xl font-bold">{count}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]">
        <section className="card overflow-hidden">
          <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-lg font-semibold">Registered accounts</h3>
            <div className="relative w-full sm:max-w-xs">
              <Search className="absolute left-3 top-3 text-slate-400" size={18} />
              <input
                className="input pl-10"
                placeholder="Search accounts..."
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            </div>
          </div>
          {loading ? (
            <div className="p-10 text-center text-slate-500">Loading users...</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-slate-600">
                  <tr>
                    {['Name', 'Email / username', 'Role', 'Branch', 'Actions'].map((heading) => (
                      <th className="px-4 py-3" key={heading}>{heading}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {visibleUsers.map((user) => (
                    <tr key={user.id} className="border-t border-slate-200">
                      <td className="px-4 py-4 font-semibold">{user.name}</td>
                      <td className="px-4 py-4 text-slate-600">{user.email || user.username}</td>
                      <td className="px-4 py-4">
                        <span className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-700">
                          {user.role}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-600">{user.branchName || 'Main pharmacy'}</td>
                      <td className="px-4 py-4">
                        {user.role === 'CASHIER' && (
                          <button
                            type="button"
                            className="btn-secondary !p-2"
                            title="Reset password"
                            aria-label={`Reset password for ${user.name}`}
                            onClick={() => {
                              setResetUser(user);
                              setNewPassword('');
                            }}
                          >
                            <KeyRound size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!visibleUsers.length && (
                <div className="p-10 text-center text-slate-400">
                  {users.length ? 'No accounts match your search.' : 'No user accounts found.'}
                </div>
              )}
            </div>
          )}
        </section>

        <section className="card p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Plus size={19} />
            </div>
            <div>
              <h3 className="text-xl font-bold">Add cashier</h3>
              <p className="text-sm text-slate-500">Create a POS team account.</p>
            </div>
          </div>
          <form className="mt-5 space-y-4" onSubmit={submit}>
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
              <label className="label" htmlFor="cashier-email">Email</label>
              <input
                id="cashier-email"
                className="input"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={(event) => setForm({ ...form, email: event.target.value })}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="cashier-password">Temporary password</label>
              <input
                id="cashier-password"
                className="input"
                type="password"
                autoComplete="new-password"
                minLength={8}
                value={form.password}
                onChange={(event) => setForm({ ...form, password: event.target.value })}
                required
              />
              <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
            </div>
            <button className="btn-primary w-full" disabled={busy}>
              {busy ? 'Creating account...' : 'Create cashier account'}
            </button>
          </form>
        </section>
      </div>
      {resetUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <form onSubmit={resetPassword} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold">Reset cashier password</h3>
                <p className="text-sm text-slate-500">{resetUser.name}</p>
              </div>
              <button type="button" aria-label="Close" onClick={() => setResetUser(null)}>
                <X size={20} />
              </button>
            </div>
            <label className="label" htmlFor="reset-cashier-password">New password</label>
            <input
              id="reset-cashier-password"
              type="password"
              className="input"
              autoComplete="new-password"
              minLength={8}
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setResetUser(null)}>
                Cancel
              </button>
              <button className="btn-primary" disabled={busy}>
                {busy ? 'Updating...' : 'Update password'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
