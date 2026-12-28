import React from 'react';
import { useEffect, useState } from 'react';
import { api, useAuth } from '../context/AuthContext';
import { AlertTriangle, Boxes, Clock3, ReceiptText, TrendingUp } from 'lucide-react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
export default function Dashboard() {
  const { user } = useAuth();
  const isCashier = user.role === 'CASHIER';
  const [data, setData] = useState(null),
    [alerts, setAlerts] = useState({ low: [], expiry: [] }),
    [sales, setSales] = useState([]),
    [transactions, setTransactions] = useState([]),
    [error, setError] = useState('');
  useEffect(() => {
    api
      .get('/reports/summary')
      .then((r) => setData(r.data))
      .catch((e) => setError(e.response?.data?.message || 'Unable to load dashboard statistics.'));
    if (isCashier) {
      api
        .get('/sales')
        .then((r) => setTransactions(r.data))
        .catch((e) => setError(e.response?.data?.message || 'Unable to load your sales.'));
    } else {
      api
        .get('/medicines/alerts')
        .then((r) => setAlerts(r.data))
        .catch((e) => setError(e.response?.data?.message || 'Unable to load inventory alerts.'));
    }
    api
      .get('/reports/sales')
      .then((r) => setSales(r.data))
      .catch((e) => setError(e.response?.data?.message || 'Unable to load sales trend.'));
  }, [isCashier]);
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-3xl font-bold text-blue-600">Good morning, {user.name.split(' ')[0]} 👋</h2>
        <p className="text-slate-500 mt-1">
          {isCashier ? 'Here is your sales overview.' : "Here is today's pharmacy overview."}
        </p>
      </div>
      {error && <div role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <Stat
          icon={TrendingUp}
          label="Today's Sales"
          value={`LKR ${(data?.todaySales || 0).toLocaleString()}`}
          note={`${data?.todayTransactions || 0} transactions`}
        />
        {isCashier ? (
          <>
            <Stat
              icon={ReceiptText}
              label="Transactions Today"
              value={data?.todayTransactions ?? '—'}
              note="Your completed sales"
            />
            <Stat
              icon={TrendingUp}
              label="Average Sale Today"
              value={`LKR ${(data?.todayAverageSale || 0).toLocaleString()}`}
              note="Your sales average"
            />
            <Stat
              icon={Boxes}
              label="Sales This Month"
              value={`LKR ${(data?.monthSales || 0).toLocaleString()}`}
              note="Your month-to-date total"
            />
          </>
        ) : (
          <>
            <Stat icon={Boxes} label="Medicines" value={data?.medicines ?? '—'} note="Active records" />
            <Stat
              icon={AlertTriangle}
              label="Low Stock"
              value={data?.low ?? alerts.low.length}
              note="Needs attention"
              danger
            />
            <Stat
              icon={Clock3}
              label="Near Expiry"
              value={data?.expiry ?? alerts.expiry.length}
              note="Within 30 days"
              danger
            />
          </>
        )}
      </div>
      <div className="grid lg:grid-cols-3 gap-5">
        <div className="card p-5 lg:col-span-2">
          <div className="flex justify-between mb-4">
            <div>
              <h3 className="font-bold">{isCashier ? 'Your Sales Trend' : 'Sales Trend'}</h3>
              <p className="text-sm text-slate-500">
                {isCashier ? 'Daily revenue from your sales' : 'Daily revenue'}
              </p>
            </div>
            <ReceiptText className="text-brand-600" />
          </div>
          <div className="h-72">
            {sales.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sales}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="_id" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="revenue" stroke="#159570" strokeWidth={3} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400">
                No sales data yet
              </div>
            )}
          </div>
        </div>
        <div className="card p-5">
          {isCashier ? (
            <>
              <h3 className="font-bold">Your Recent Transactions</h3>
              <div className="mt-4 space-y-3">
                {transactions.slice(0, 5).map((sale) => (
                  <div key={sale._id} className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-semibold">{sale.invoiceNumber}</span>
                      <span className="text-sm font-bold text-brand-700">
                        LKR {sale.total.toLocaleString()}
                      </span>
                    </div>
                    <div className="mt-1 text-xs text-slate-500">
                      {new Date(sale.createdAt).toLocaleString()}
                    </div>
                  </div>
                ))}
                {!transactions.length && (
                  <p className="text-sm text-slate-500">You have no transactions yet.</p>
                )}
              </div>
            </>
          ) : (
            <>
              <h3 className="font-bold">Alerts</h3>
              <div className="mt-4 space-y-3">
                {alerts.low.slice(0, 4).map((m) => (
                  <div key={m._id} className="p-3 rounded-xl bg-amber-50">
                    <div className="font-semibold text-sm">Low stock</div>
                    <div className="text-sm">
                      {m.name} — {m.quantity} left
                    </div>
                  </div>
                ))}
                {alerts.expiry.slice(0, 4).map((m) => (
                  <div key={m._id} className="p-3 rounded-xl bg-red-50">
                    <div className="font-semibold text-sm text-red-700">Expiry alert</div>
                    <div className="text-sm">
                      {m.name} — {new Date(m.expiryDate).toLocaleDateString()}
                    </div>
                  </div>
                ))}
                {!alerts.low.length && !alerts.expiry.length && (
                  <p className="text-sm text-slate-500">No active alerts 🎉</p>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
function Stat({ icon: Icon, label, value, note, danger }) {
  return (
    <div className="card p-5">
      <div className="flex justify-between">
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="text-2xl font-bold mt-2">{value}</p>
          <p className="text-xs text-slate-500 mt-1">{note}</p>
        </div>
        <div
          className={`h-11 w-11 rounded-xl flex items-center justify-center ${danger ? 'bg-red-50 text-red-600' : 'bg-brand-50 text-brand-600'}`}
        >
          <Icon size={21} />
        </div>
      </div>
    </div>
  );
}
