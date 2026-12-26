import React from 'react';
import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { api, useAuth } from '../context/AuthContext';
import { Plus, Search, Edit3, Trash2, X } from 'lucide-react';
const medicineFields = [
  ['name', 'Medicine Name'],
  ['category', 'Category'],
  ['batchNumber', 'Batch Number'],
  ['quantity', 'Quantity'],
  ['purchasePrice', 'Purchase Price'],
  ['unitPrice', 'Selling Price'],
  ['manufacturingDate', 'Manufacturing Date'],
  ['expiryDate', 'Expiry Date'],
  ['reorderLevel', 'Reorder Level'],
];
const empty = {
  name: '',
  category: '',
  batchNumber: '',
  quantity: 0,
  purchasePrice: '',
  unitPrice: 0,
  manufacturingDate: '',
  expiryDate: '',
  reorderLevel: 10,
  supplier: '',
};
export default function Inventory() {
  const { user } = useAuth();
  const location = useLocation();
  const selectedBranchId = new URLSearchParams(location.search).get('branchId');
  const inventoryParams = selectedBranchId ? { branchId: selectedBranchId } : {};
  const isBranch = user.role === 'BRANCH';
  const isOwner = user.role === 'OWNER';
  const [items, setItems] = useState([]),
    [suppliers, setSuppliers] = useState([]),
    [q, setQ] = useState(''),
    [open, setOpen] = useState(false),
    [form, setForm] = useState(empty),
    [edit, setEdit] = useState(null),
    [error, setError] = useState('');
  const load = () =>
    api
      .get('/medicines', { params: { q, ...inventoryParams } })
      .then((r) => setItems(r.data))
      .catch((requestError) => {
        setError(requestError.response?.data?.message || 'Unable to load medicines.');
      });
  useEffect(() => {
    load();
    if (isOwner || isBranch)
      api
        .get('/suppliers', { params: inventoryParams })
        .then((r) => setSuppliers(r.data))
        .catch((requestError) => {
          setError(requestError.response?.data?.message || 'Unable to load suppliers.');
        });
  }, [selectedBranchId]);
  const save = async (e) => {
    e.preventDefault();
    setError('');
    const body = {
      ...form,
      quantity: Number(form.quantity),
      purchasePrice: form.purchasePrice === '' ? undefined : Number(form.purchasePrice),
      unitPrice: Number(form.unitPrice),
      manufacturingDate: form.manufacturingDate || undefined,
      reorderLevel: Number(form.reorderLevel),
      supplier: form.supplier || undefined,
    };
    try {
      if (edit) await api.put(`/medicines/${edit}`, body, { params: inventoryParams });
      else await api.post('/medicines', body, { params: inventoryParams });
      setOpen(false);
      setEdit(null);
      setForm(empty);
      await load();
    } catch (e) {
      setError(e.response?.data?.message || 'Unable to save medicine.');
    }
  };
  const canEdit = isOwner;
  const editMedicine = (m) => {
    setForm({
      ...m,
      purchasePrice: m.purchasePrice ?? '',
      expiryDate: m.expiryDate.slice(0, 10),
      manufacturingDate: m.manufacturingDate ? m.manufacturingDate.slice(0, 10) : '',
      supplier: m.supplier?._id || '',
    });
    setEdit(m._id);
    setOpen(!isBranch);
  };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-3 justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold">
            {isBranch || selectedBranchId ? 'Branch Inventory' : 'Medicine Inventory'}
          </h2>
          <p className="text-slate-500">
            {isBranch
              ? 'View your branch inventory and add medicines to this branch.'
              : selectedBranchId
                ? `Owner-managed inventory for ${location.state?.branchName || 'this branch'}.`
              : 'Manage medicines, batches, stock and expiry dates.'}
          </p>
        </div>
        {canEdit && (
          <button
            className="btn-primary"
            onClick={() => {
              setForm(empty);
              setEdit(null);
              setOpen(true);
            }}
          >
            <Plus size={18} />
            Add Medicine
          </button>
        )}
      </div>
      {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      {isBranch && (
        <section className="card space-y-4 p-5">
          <div>
            <h3 className="text-lg font-bold">Add Medicine</h3>
            <p className="text-sm text-slate-500">
              New medicines are saved to your branch inventory.
            </p>
          </div>
          <form onSubmit={save} className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {medicineFields.map(([field, label]) => (
              <div key={field}>
                <label className="label">{label}</label>
                <input
                  className="input"
                  required={!['purchasePrice', 'manufacturingDate'].includes(field)}
                  value={form[field] ?? ''}
                  type={
                    ['quantity', 'purchasePrice', 'unitPrice', 'reorderLevel'].includes(field)
                      ? 'number'
                      : ['manufacturingDate', 'expiryDate'].includes(field)
                        ? 'date'
                        : 'text'
                  }
                  min={
                    ['quantity', 'purchasePrice', 'unitPrice', 'reorderLevel'].includes(field)
                      ? 0
                      : undefined
                  }
                  step={['purchasePrice', 'unitPrice'].includes(field) ? '0.01' : '1'}
                  onChange={(event) => setForm({ ...form, [field]: event.target.value })}
                />
              </div>
            ))}
            <div>
              <label className="label">Supplier</label>
              <select
                className="input"
                value={form.supplier || ''}
                onChange={(event) => setForm({ ...form, supplier: event.target.value })}
              >
                <option value="">Select supplier</option>
                {suppliers.map((supplier) => (
                  <option key={supplier._id} value={supplier._id}>
                    {supplier.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end justify-end md:col-span-2 xl:col-span-3">
              <button className="btn-primary" type="submit">
                Save Medicine
              </button>
            </div>
          </form>
        </section>
      )}
      <div className="card p-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-3 text-slate-400" size={18} />
          <input
            className="input pl-10"
            placeholder="Search medicine, category or batch..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && load()}
          />
        </div>
      </div>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500">
              <tr>
                {[
                  'Medicine',
                  'Category',
                  'Batch',
                  'Stock',
                  'Purchase Price',
                  'Selling Price',
                  'Manufactured',
                  'Expiry',
                  'Supplier',
                  'Status',
                  'Actions',
                ].map((h) => (
                  <th key={h} className="text-left px-4 py-3 font-semibold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {items.map((m) => {
                const expired = new Date(m.expiryDate) < new Date();
                const low = m.quantity <= m.reorderLevel;
                return (
                  <tr key={m._id} className="border-t">
                    <td className="px-4 py-4 font-semibold">{m.name}</td>
                    <td className="px-4 py-4">{m.category}</td>
                    <td className="px-4 py-4">{m.batchNumber}</td>
                    <td className="px-4 py-4">{m.quantity}</td>
                    <td className="px-4 py-4">
                      {m.purchasePrice == null ? '—' : `LKR ${m.purchasePrice.toFixed(2)}`}
                    </td>
                    <td className="px-4 py-4">LKR {m.unitPrice.toFixed(2)}</td>
                    <td className="px-4 py-4">
                      {m.manufacturingDate
                        ? new Date(m.manufacturingDate).toLocaleDateString()
                        : '—'}
                    </td>
                    <td className={`px-4 py-4 ${expired ? 'text-red-600 font-semibold' : ''}`}>
                      {new Date(m.expiryDate).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-4">{m.supplier?.name || '—'}</td>
                    <td className="px-4 py-4">
                      {expired ? (
                        <span className="text-red-600">Expired</span>
                      ) : low ? (
                        <span className="text-amber-600">Low stock</span>
                      ) : (
                        <span className="text-emerald-600">Normal</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {canEdit && (
                        <div className="flex gap-2">
                          <button
                            className="btn-secondary !p-2"
                            onClick={() => {
                              editMedicine(m);
                            }}
                          >
                            <Edit3 size={15} />
                          </button>
                          <button
                            className="btn-secondary !p-2 text-red-600"
                            onClick={async () => {
                              if (confirm('Deactivate this medicine?')) {
                                await api.delete(`/medicines/${m._id}`, { params: inventoryParams });
                                load();
                              }
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!items.length && (
            <div className="p-10 text-center text-slate-400">No medicines found.</div>
          )}
        </div>
      </div>
      {open && (
        <Modal title={edit ? 'Edit Medicine' : 'Add Medicine'} close={() => setOpen(false)}>
          <form onSubmit={save} className="grid md:grid-cols-2 gap-4">
            {medicineFields.map(([k, l]) => (
              <div key={k}>
                <label className="label">{l}</label>
                <input
                  className="input"
                  required={!['purchasePrice', 'manufacturingDate'].includes(k)}
                  value={form[k] ?? ''}
                  type={
                    ['quantity', 'purchasePrice', 'unitPrice', 'reorderLevel'].includes(k)
                      ? 'number'
                      : ['manufacturingDate', 'expiryDate'].includes(k)
                        ? 'date'
                        : 'text'
                  }
                  min={['quantity', 'purchasePrice', 'unitPrice', 'reorderLevel'].includes(k) ? 0 : undefined}
                  step={['purchasePrice', 'unitPrice'].includes(k) ? '0.01' : '1'}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                />
              </div>
            ))}
            <div>
              <label className="label">Supplier</label>
              <select
                className="input"
                value={form.supplier || ''}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
              >
                <option value="">Select supplier</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2 flex justify-end gap-2">
              <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>
                Cancel
              </button>
              <button className="btn-primary">Save Medicine</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
function Modal({ title, close, children }) {
  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-auto">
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
