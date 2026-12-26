import React from 'react';
import { useEffect, useRef, useState } from 'react';
import { api } from '../context/AuthContext';
import { MapPin, Phone, Search, Store, AlertTriangle } from 'lucide-react';

export default function Availability() {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null); // null = nothing searched yet
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const reqId = useRef(0);

  useEffect(() => {
    const term = q.trim();
    if (!term) {
      setResults(null);
      setError('');
      return;
    }
    const id = ++reqId.current;
    setLoading(true);
    const t = setTimeout(async () => {
      try {
        const r = await api.get('/medicines/availability', { params: { q: term } });
        if (id !== reqId.current) return; // a newer search is already running
        setResults(r.data);
        setError('');
      } catch (e) {
        if (id !== reqId.current) return;
        setResults([]);
        setError(e.response?.data?.message || 'Search failed. Please try again.');
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, 300);
    return () => clearTimeout(t);
  }, [q]);

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-3xl font-bold">Find Medicine</h2>
        <p className="text-slate-500">
          Search any medicine and see which pharmacies (main branch and sub-branches) have it in
          stock right now.
        </p>
      </div>

      <div className="card p-4">
        <div className="relative max-w-xl">
          <Search className="absolute left-3 top-3 text-slate-400" size={18} />
          <input
            className="input pl-10"
            placeholder="         Type a medicine name, e.g. Paracetamol"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
        </div>
      </div>

      {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}

      {results === null && (
        <div className="card p-10 text-center text-slate-400">
          Start typing to check availability across all pharmacies.
        </div>
      )}

      {results !== null && !loading && !results.length && !error && (
        <div className="card p-10 text-center text-slate-500">
          <div className="font-semibold">Not available in any pharmacy</div>
          <div className="text-sm text-slate-400 mt-1">
            No branch currently has “{q.trim()}” in stock (expired batches are not counted).
          </div>
        </div>
      )}

      {loading && results === null && (
        <div className="card p-10 text-center text-slate-400">Searching...</div>
      )}

      <div className="space-y-4">
        {(results || []).map((m) => (
          <div className="card overflow-hidden" key={m.name}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-4">
              <div>
                <h3 className="text-lg font-bold">{m.name}</h3>
                <p className="text-sm text-slate-500">{m.category}</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
                Available at {m.pharmacies.length} pharmac{m.pharmacies.length === 1 ? 'y' : 'ies'}
              </span>
            </div>
            <div className="divide-y divide-slate-100">
              {m.pharmacies.map((p) => (
                <div
                  key={p.pharmacyId}
                  className="px-5 py-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex gap-3">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                        <Store size={19} />
                      </div>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold">{p.pharmacyName}</span>
                          {p.isMain && (
                            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                              Main
                            </span>
                          )}
                          {p.isYou && (
                            <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">
                              Your pharmacy
                            </span>
                          )}
                        </div>
                        <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-500">
                          {p.address && (
                            <span className="flex items-center gap-1">
                              <MapPin size={13} /> {p.address}
                            </span>
                          )}
                          {p.contactNumber && (
                            <a
                              className="flex items-center gap-1 hover:text-brand-600"
                              href={`tel:${p.contactNumber}`}
                            >
                              <Phone size={13} /> {p.contactNumber}
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-6 text-sm">
                      <div>
                        <div className="text-xs text-slate-400">In stock</div>
                        <div className="font-bold">
                          {p.quantity}
                          {p.low && (
                            <span className="ml-2 inline-flex items-center gap-1 text-xs font-medium text-amber-600">
                              <AlertTriangle size={12} /> Low
                            </span>
                          )}
                        </div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Selling Price</div>
                        <div className="font-bold text-brand-700">LKR {p.unitPrice.toFixed(2)}</div>
                      </div>
                      <div>
                        <div className="text-xs text-slate-400">Next expiry</div>
                        <div>{new Date(p.expiryDate).toLocaleDateString()}</div>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
                    <table className="w-full text-sm">
                      <thead className="bg-slate-50 text-left text-slate-500">
                        <tr>
                          {['Batch Number', 'Available Quantity', 'Expiry Date'].map((h) => (
                            <th className="px-3 py-2 font-medium" key={h}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {p.batchDetails.map((batch, index) => (
                          <tr
                            className="border-t border-slate-100"
                            key={`${batch.batchNumber}-${index}`}
                          >
                            <td className="px-3 py-2 font-mono">{batch.batchNumber}</td>
                            <td className="px-3 py-2">{batch.quantity}</td>
                            <td className="px-3 py-2">
                              {new Date(batch.expiryDate).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
