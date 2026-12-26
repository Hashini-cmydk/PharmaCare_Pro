import React from 'react';
import { useEffect, useState } from 'react';
import { api } from '../context/AuthContext';
export default function Sales() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    api.get('/sales').then((r) => setRows(r.data));
  }, []);
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-bold">Sales History</h2>
        <p className="text-slate-500">Searchable transaction history for auditing and analysis.</p>
      </div>
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                {['Invoice', 'Date', 'Customer', 'Items', 'Payment', 'Total', 'Cashier'].map(
                  (h) => (
                    <th className="text-left px-4 py-3" key={h}>
                      {h}
                    </th>
                  ),
                )}
              </tr>
            </thead>
            <tbody>
              {rows.map((s) => (
                <tr className="border-t" key={s._id}>
                  <td className="px-4 py-4 font-semibold">{s.invoiceNumber}</td>
                  <td className="px-4 py-4">{new Date(s.createdAt).toLocaleString()}</td>
                  <td className="px-4 py-4">{s.customerName}</td>
                  <td className="px-4 py-4">{s.items.length}</td>
                  <td className="px-4 py-4">{s.paymentMethod}</td>
                  <td className="px-4 py-4 font-semibold">LKR {s.total.toFixed(2)}</td>
                  <td className="px-4 py-4">{s.cashier?.name}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!rows.length && <div className="p-10 text-center text-slate-400">No sales yet.</div>}
        </div>
      </div>
    </div>
  );
}
