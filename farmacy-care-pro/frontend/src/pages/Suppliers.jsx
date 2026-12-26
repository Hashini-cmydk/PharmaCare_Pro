import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { api, useAuth } from '../context/AuthContext';
import { Building2, Edit3, Mail, MapPin, Plus, Search, Trash2, X } from 'lucide-react';
const empty = { name: '', contactNumber: '', email: '', address: '' };
export default function Suppliers() {
  const { user } = useAuth();
  const [rows, setRows] = useState([]),
    [form, setForm] = useState(empty),
    [open, setOpen] = useState(false),
    [edit, setEdit] = useState(null),
    [query, setQuery] = useState(''),
    [loading, setLoading] = useState(true),
    [saving, setSaving] = useState(false),
    [error, setError] = useState('');
  const canManage = user.role !== 'CASHIER';
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get('/suppliers');
      setRows(response.data);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load suppliers.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, []);
  const filteredRows = useMemo(() => {
    const value = query.trim().toLowerCase();
    if (!value) return rows;
    return rows.filter((supplier) =>
      [supplier.name, supplier.contactNumber, supplier.email, supplier.address]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(value)),
    );
  }, [query, rows]);
  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      if (edit) await api.put(`/suppliers/${edit}`, form);
      else await api.post('/suppliers', form);
      setOpen(false);
      setEdit(null);
      setForm(empty);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save supplier.');
    } finally {
      setSaving(false);
    }
  };
  const remove = async (id) => {
    if (!confirm('Deactivate this supplier?')) return;
    setError('');
    try {
      await api.delete(`/suppliers/${id}`);
      await load();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to deactivate supplier.');
    }
  };
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold">Suppliers</h2>
          <p className="text-slate-500">Supplier contacts and pharmacy supply partners.</p>
        </div>
        {canManage && (
          <button
            className="btn-primary"
            onClick={() => {
              setForm(empty);
              setEdit(null);
              setOpen(true);
            }}
          >
            <Plus size={18} />
            Add Supplier
          </button>
        )}
      </div>
      {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-3 text-slate-400" size={18} />
          <input
            className="input pl-10"
            placeholder="Search suppliers..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>
      {loading ? (
        <div className="card p-10 text-center text-slate-500">Loading suppliers...</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filteredRows.map((s) => (
            <div className="card p-5" key={s._id}>
              <div className="flex justify-between gap-3">
                <div className="flex gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Building2 size={21} />
                  </div>
                  <div>
                    <h3 className="font-bold">{s.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
                      <MapPin size={14} /> {s.address || 'No address'}
                    </p>
                  </div>
                </div>
                {canManage && (
                  <div className="flex gap-1">
                    <button
                      className="btn-secondary !p-2"
                      onClick={() => {
                        setForm(s);
                        setEdit(s._id);
                        setOpen(true);
                      }}
                      aria-label={`Edit ${s.name}`}
                    >
                      <Edit3 size={15} />
                    </button>
                    <button
                      className="btn-secondary !p-2 text-red-600"
                      onClick={() => remove(s._id)}
                      aria-label={`Deactivate ${s.name}`}
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                )}
              </div>
              <div className="mt-5 space-y-2 border-t border-slate-100 pt-4 text-sm">
                <p>{s.contactNumber || 'No contact number'}</p>
                <p className="flex items-center gap-2 text-slate-500">
                  <Mail size={14} /> {s.email || 'No email address'}
                </p>
              </div>
            </div>
          ))}
          {!filteredRows.length && (
            <div className="card p-10 text-center text-slate-400 md:col-span-2 xl:col-span-3">
              No suppliers found.
            </div>
          )}
        </div>
      )}
      {open && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg">
            <div className="flex justify-between">
              <h3 className="font-bold text-lg">{edit ? 'Edit Supplier' : 'Add Supplier'}</h3>
              <button onClick={() => setOpen(false)}>
                <X />
              </button>
            </div>
            <form onSubmit={save} className="mt-5 space-y-4">
              {[
                ['name', 'Name'],
                ['contactNumber', 'Contact Number'],
                ['email', 'Email'],
                ['address', 'Address'],
              ].map(([k, l]) => (
                <div key={k}>
                  <label className="label">{l}</label>
                  <input
                    className="input"
                    value={form[k] || ''}
                    onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                    required={k === 'name'}
                  />
                </div>
              ))}
              <button className="btn-primary w-full" disabled={saving}>
                {saving ? 'Saving...' : 'Save Supplier'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
