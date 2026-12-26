import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { api, MAIN_SESSION_KEY, useAuth } from '../context/AuthContext';
import {
  Edit3,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  MapPin,
  Phone,
  Plus,
  Power,
  Search,
  Store,
  X,
} from 'lucide-react';

const empty = { name: '', address: '', contactNumber: '', username: '', password: '' };
const errMsg = (e, fallback) => e.response?.data?.message || fallback;

export default function Branches() {
  const { user } = useAuth();
  if (user.role !== 'OWNER') return <Navigate to="/" replace />;
  return <BranchManager />;
}

function BranchManager() {
  const navigate = useNavigate();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [modal, setModal] = useState(null); // {type:'create'|'edit'|'password', branch?}
// get load  branch details
  const load = async () => {
    try {
      const r = await api.get('/branches');
      setRows(r.data);
      setError('');
    } catch (e) {
      setError(errMsg(e, 'Unable to load branches.'));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
// serch branch
  const filtered = useMemo(() => {
    const v = query.trim().toLowerCase();
    if (!v) return rows;
    return rows.filter((b) =>
      [b.name, b.address, b.contactNumber, b.username].some((f) =>
        String(f || '')
          .toLowerCase()
          .includes(v),
      ),
    );
  }, [rows, query]);
// cal Branch Statistics
  const stats = {
    total: rows.length,
    active: rows.filter((b) => b.active).length,
    inactive: rows.filter((b) => !b.active).length,
  };
// Branch Activate / Deactivate
  const toggle = async (b) => {
    const msg = b.active
      ? `Deactivate ${b.name}? Its staff will not be able to log in and its stock will be hidden from medicine search.`
      : `Activate ${b.name}?`;
    if (!confirm(msg)) return;
    try {
      await api.put(`/branches/${b._id}`, { active: !b.active });
      await load();
    } catch (e) {
      setError(errMsg(e, 'Unable to update branch.'));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold">Branches</h2>
          <p className="text-slate-500">
            Create sub-branch pharmacies, give them a username and password, and manage them from
            here.
          </p>
        </div>
        <button className="btn-primary" onClick={() => setModal({ type: 'create' })}>
          <Plus size={18} />
          Add Branch
        </button>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {notice && (
        <div className="rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{notice}</div>
      )}

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Total branches', stats.total, 'text-brand-600'],
          ['Active', stats.active, 'text-emerald-600'],
          ['Inactive', stats.inactive, 'text-red-600'],
        ].map(([l, v, c]) => (
          <div className="card p-4" key={l}>
            <div className="flex items-center justify-between text-slate-500">
              <span>{l}</span>
              <Store size={18} className={c} />
            </div>
            <div className="mt-3 text-3xl font-bold">{v}</div>
          </div>
        ))}
      </div>

      <div className="card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-3 text-slate-400" size={18} />
          <input
            className="input pl-10"
            placeholder="      Search branches..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="card p-10 text-center text-slate-500">Loading branches...</div>
      ) : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-slate-600">
                <tr>
                  {['Branch', 'Login username', 'Medicines', 'Today', 'Status', 'Actions'].map(
                    (h) => (
                      <th className="px-4 py-3" key={h}>
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((b) => (
                  <tr className="border-t border-slate-200" key={b._id}>
                    <td className="px-4 py-4">
                      <div className="font-semibold">{b.name}</div>
                      <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-slate-500">
                        {b.address && (
                          <span className="flex items-center gap-1">
                            <MapPin size={12} /> {b.address}
                          </span>
                        )}
                        {b.contactNumber && (
                          <span className="flex items-center gap-1">
                            <Phone size={12} /> {b.contactNumber}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-4 font-mono text-slate-700">{b.username}</td>
                    <td className="px-4 py-4">
                      {b.medicines}
                      {b.lowStock > 0 && (
                        <span className="ml-2 text-xs font-medium text-amber-600">
                          {b.lowStock} low
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-semibold">LKR {b.todaySales.toLocaleString()}</div>
                      <div className="text-xs text-slate-500">{b.todayTransactions} sales</div>
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${b.active ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}
                      >
                        {b.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          className="btn-secondary !p-2"
                          title="Edit details"
                          onClick={() => setModal({ type: 'edit', branch: b })}
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          className="btn-secondary !p-2"
                          title="Reset password"
                          onClick={() => setModal({ type: 'password', branch: b })}
                        >
                          <KeyRound size={15} />
                        </button>
                        <button
                          className={`btn-secondary !p-2 ${b.active ? 'text-red-600' : 'text-emerald-600'}`}
                          title={b.active ? 'Deactivate' : 'Activate'}
                          onClick={() => toggle(b)}
                        >
                          <Power size={15} />
                        </button>
                        <button
                          className="btn-secondary !p-2"
                          title="Enter branch"
                          aria-label={`Enter ${b.name}`}
                          disabled={!b.active}
                          onClick={() => {
                            const token = localStorage.getItem('pc_token');
                            if (token) {
                              sessionStorage.setItem(
                                MAIN_SESSION_KEY,
                                JSON.stringify({ token, branchId: b._id }),
                              );
                            }
                            navigate(`/login?branchId=${encodeURIComponent(b._id)}`, {
                              state: { branchName: b.name, username: b.username },
                            });
                          }}
                        >
                          <LogIn size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!filtered.length && (
              <div className="p-10 text-center text-slate-400">
                {rows.length ? 'No branches match your search.' : 'No sub-branches yet. Click “Add Branch”.'}
              </div>
            )}
          </div>
        </div>
      )}

      {modal?.type === 'create' && (
        <BranchForm
          title="Add Branch"
          close={() => setModal(null)}
          onDone={(m) => {
            setModal(null);
            setNotice(m);
            load();
          }}
        />
      )}
      {modal?.type === 'edit' && (
        <BranchForm
          title="Edit Branch"
          branch={modal.branch}
          close={() => setModal(null)}
          onDone={(m) => {
            setModal(null);
            setNotice(m);
            load();
          }}
        />
      )}
      {modal?.type === 'password' && (
        <PasswordForm
          branch={modal.branch}
          close={() => setModal(null)}
          onDone={(m) => {
            setModal(null);
            setNotice(m);
          }}
        />
      )}
    </div>
  );
}

function Modal({ title, close, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-lg max-h-[90vh] overflow-auto">
        <div className="p-5 border-b flex justify-between items-center">
          <h3 className="font-bold text-lg">{title}</h3>
          <button onClick={close}>
            <X />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

function PasswordInput({ value, onChange, placeholder }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <input
        className="input pr-11"
        type={show ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete="new-password"
        minLength={8}
        required
      />
      <button
        type="button"
        className="absolute right-3 top-3 text-slate-400"
        onClick={() => setShow(!show)}
        aria-label={show ? 'Hide password' : 'Show password'}
      >
        {show ? <EyeOff size={18} /> : <Eye size={18} />}
      </button>
    </div>
  );
}

function BranchForm({ title, branch, close, onDone }) {
  const editing = Boolean(branch);
  const [form, setForm] = useState(
    editing
      ? {
          name: branch.name || '',
          address: branch.address || '',
          contactNumber: branch.contactNumber || '',
          username: branch.username || '',
        }
      : empty,
  );
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      if (editing) {
        await api.put(`/branches/${branch._id}`, form);
        onDone(`${form.name} updated.`);
      } else {
        await api.post('/branches', form);
        onDone(`${form.name} created. Give the username and password to that branch.`);
      }
    } catch (x) {
      setErr(errMsg(x, 'Unable to save branch.'));
      setBusy(false);
    }
  };

  return (
    <Modal title={title} close={close}>
      <form onSubmit={submit} className="space-y-4">
        {err && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</div>}
        <div>
          <label className="label">Branch Name</label>
          <input
            className="input"
            value={form.name}
            onChange={set('name')}
            placeholder="e.g. Kandy Branch"
            required
          />
        </div>
        <div>
          <label className="label">Address</label>
          <input className="input" value={form.address} onChange={set('address')} />
        </div>
        <div>
          <label className="label">Contact Number</label>
          <input className="input" value={form.contactNumber} onChange={set('contactNumber')} />
        </div>
        <div>
          <label className="label">Login Username</label>
          <input
            className="input"
            value={form.username}
            onChange={set('username')}
            placeholder="e.g. kandy"
            pattern="[A-Za-z0-9._\-]{3,30}"
            title="3-30 characters: letters, numbers, dot, dash or underscore"
            autoComplete="off"
            required
          />
        </div>
        {!editing && (
          <div>
            <label className="label">Password</label>
            <PasswordInput
              value={form.password}
              onChange={set('password')}
              placeholder="At least 8 characters"
            />
          </div>
        )}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={close}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {busy ? 'Saving...' : editing ? 'Save Changes' : 'Create Branch'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function PasswordForm({ branch, close, onDone }) {
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    try {
      await api.post(`/branches/${branch._id}/password`, { password });
      onDone(`Password for ${branch.name} (${branch.username}) updated.`);
    } catch (x) {
      setErr(errMsg(x, 'Unable to update password.'));
      setBusy(false);
    }
  };
  return (
    <Modal title={`Reset password - ${branch.name}`} close={close}>
      <form onSubmit={submit} className="space-y-4">
        {err && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</div>}
        <p className="text-sm text-slate-500">
          Username: <span className="font-mono text-slate-700">{branch.username}</span>
        </p>
        <div>
          <label className="label">New Password</label>
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="At least 8 characters"
          />
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-secondary" onClick={close}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {busy ? 'Saving...' : 'Update Password'}
          </button>
        </div>
      </form>
    </Modal>
  );
}

