import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { api } from '../context/AuthContext';
import { Plus, Trash2, ReceiptText, Search } from 'lucide-react';
export default function Billing() {
  const [meds, setMeds] = useState([]),
    [q, setQ] = useState(''),
    [cart, setCart] = useState([]),
    [customer, setCustomer] = useState('Walk-in Customer'),
    [medicineQuery, setMedicineQuery] = useState(''),
    [selectedMedicine, setSelectedMedicine] = useState(null),
    [quantity, setQuantity] = useState('1'),
    [payment, setPayment] = useState('CASH'),
    [done, setDone] = useState(null);
  useEffect(() => {
    api.get('/medicines').then((r) => setMeds(r.data));
  }, []);
  const total = useMemo(() => cart.reduce((a, i) => a + i.unitPrice * i.quantity, 0), [cart]);
  const add = (m) =>
    setCart((c) => {
      const x = c.find((i) => i.medicine === m._id);
      if (x)
        return c.map((i) =>
          i.medicine === m._id ? { ...i, quantity: Math.min(i.quantity + 1, m.quantity) } : i,
        );
      return [
        ...c,
        { medicine: m._id, name: m.name, unitPrice: m.unitPrice, quantity: 1, max: m.quantity },
      ];
    });
  const medicineMatches = useMemo(() => {
    const search = medicineQuery.trim().toLowerCase();
    if (!search) return [];
    return meds.filter((m) => m.quantity > 0 && m.name.toLowerCase().includes(search));
  }, [medicineQuery, meds]);
  const addQuantity = (m, amount) =>
    setCart((c) => {
      const x = c.find((i) => i.medicine === m._id);
      if (x)
        return c.map((i) =>
          i.medicine === m._id
            ? { ...i, quantity: Math.min(i.quantity + amount, m.quantity) }
            : i,
        );
      return [
        ...c,
        {
          medicine: m._id,
          name: m.name,
          unitPrice: m.unitPrice,
          quantity: Math.min(amount, m.quantity),
          max: m.quantity,
        },
      ];
    });
  const selectMedicine = (m) => {
    setSelectedMedicine(m);
    setMedicineQuery(m.name);
  };
  const addSelectedMedicine = (event) => {
    event.preventDefault();
    const amount = Number(quantity);
    if (!selectedMedicine || !Number.isSafeInteger(amount) || amount < 1) return;
    addQuantity(selectedMedicine, amount);
    setMedicineQuery('');
    setSelectedMedicine(null);
    setQuantity('1');
  };
  const checkout = async () => {
    try {
      const r = await api.post('/sales', {
        items: cart,
        paymentMethod: payment,
        customerName: customer,
      });
      setDone(r.data);
      setCart([]);
      api.get('/medicines').then((r) => setMeds(r.data));
    } catch (e) {
      alert(e.response?.data?.message || 'Billing failed');
    }
  };
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-bold text-blue-600">POS Billing</h2>
        <p className="text-slate-500">Fast customer billing with automatic stock deduction.</p>
      </div>
      <div className="grid xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 card p-5">
          <div className="relative mb-4">
            <Search className="absolute left-3 top-3 text-slate-400" size={18} />
            <input
              className="input pl-10"
              placeholder="Search medicines..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {meds
              .filter(
                (m) =>
                  m.quantity > 0 &&
                  (m.name.toLowerCase().includes(q.toLowerCase()) ||
                    m.category.toLowerCase().includes(q.toLowerCase())),
              )
              .map((m) => (
                <button
                  key={m._id}
                  onClick={() => add(m)}
                  className="text-left p-4 rounded-2xl border hover:border-brand-500 hover:bg-brand-50"
                >
                  <div className="font-semibold">{m.name}</div>
                  <div className="text-xs text-slate-500">
                    {m.category} · {m.quantity} in stock
                  </div>
                  <div className="mt-2 font-bold text-brand-700">LKR {m.unitPrice.toFixed(2)}</div>
                </button>
              ))}
          </div>
        </div>
        <div className="card p-5 h-fit">
          <div className="flex items-center gap-2 mb-4">
            <ReceiptText className="text-brand-600" />
            <h3 className="font-bold text-lg">Current Bill</h3>
          </div>
          <form className="mb-3" onSubmit={addSelectedMedicine}>
            <div className="grid grid-cols-[minmax(0,1fr)_5rem_auto] items-end gap-2">
              <div className="relative min-w-0">
                <label className="label" htmlFor="medicine-search">
                  Medicine
                </label>
                <input
                  id="medicine-search"
                  className="input"
                  placeholder="Search medicine..."
                  value={medicineQuery}
                  onChange={(e) => {
                    setMedicineQuery(e.target.value);
                    setSelectedMedicine(null);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !selectedMedicine && medicineMatches.length) {
                      e.preventDefault();
                      selectMedicine(medicineMatches[0]);
                    }
                  }}
                  autoComplete="off"
                  role="combobox"
                  aria-expanded={medicineQuery.trim().length > 0 && !selectedMedicine}
                  aria-controls="medicine-suggestions"
                />
                {medicineQuery.trim() && !selectedMedicine && (
                  <div
                    id="medicine-suggestions"
                    className="absolute left-0 right-0 top-full z-10 mt-1 max-h-60 overflow-auto rounded-xl border border-slate-200 bg-white shadow-lg"
                    role="listbox"
                  >
                    {medicineMatches.length ? (
                      medicineMatches.map((m) => (
                        <button
                          key={m._id}
                          type="button"
                          className="block w-full px-3 py-2 text-left text-sm hover:bg-brand-50"
                          onClick={() => selectMedicine(m)}
                          role="option"
                          aria-selected="false"
                        >
                          {m.name}
                        </button>
                      ))
                    ) : (
                      <div className="px-3 py-2 text-sm text-slate-500">
                        No available medicines found
                      </div>
                    )}
                  </div>
                )}
              </div>
              <div>
                <label className="label" htmlFor="medicine-quantity">
                  Quantity
                </label>
                <input
                  id="medicine-quantity"
                  className="input"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={quantity}
                  onChange={(e) => {
                    if (/^\d*$/.test(e.target.value)) setQuantity(e.target.value);
                  }}
                />
              </div>
              <button
                className="btn-primary"
                type="submit"
                disabled={
                  !selectedMedicine ||
                  !Number.isSafeInteger(Number(quantity)) ||
                  Number(quantity) < 1
                }
              >
                Add
              </button>
            </div>
          </form>
          <label className="label">Payment</label>
          <select
            className="input mb-4"
            value={payment}
            onChange={(e) => setPayment(e.target.value)}
          >
            <option>CASH</option>
            <option>CARD</option>
            <option>OTHER</option>
          </select>
          <div className="space-y-3 max-h-72 overflow-auto">
            {cart.map((i) => (
              <div key={i.medicine} className="flex items-center justify-between border-b pb-3">
                <div>
                  <div className="font-medium text-sm">{i.name}</div>
                  <div className="text-xs text-slate-500">
                    LKR {i.unitPrice.toFixed(2)} × {i.quantity}
                  </div>
                </div>
                <button
                  className="text-red-500"
                  onClick={() => setCart((c) => c.filter((x) => x.medicine !== i.medicine))}
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="border-t mt-4 pt-4 flex justify-between text-xl font-bold">
            <span>Total</span>
            <span>LKR {total.toFixed(2)}</span>
          </div>
          <button
            disabled={!cart.length}
            onClick={checkout}
            className="btn-primary w-full mt-4 disabled:opacity-40"
          >
            Complete Sale
          </button>
        </div>
      </div>
      {done && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <div className="card p-8 max-w-md w-full text-center">
            <div className="mx-auto h-16 w-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center">
              <ReceiptText />
            </div>
            <h3 className="text-2xl font-bold mt-4">Sale Completed</h3>
            <p className="text-slate-500 mt-2">{done.invoiceNumber}</p>
            <div className="text-3xl font-bold mt-4">LKR {done.total.toFixed(2)}</div>
            <button className="btn-primary mt-6" onClick={() => setDone(null)}>
              New Bill
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
