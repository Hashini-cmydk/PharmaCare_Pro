import React from 'react';
import { useEffect, useMemo, useState } from 'react';
import { api, useAuth } from '../context/AuthContext';
import { Download, FileBarChart, RefreshCw } from 'lucide-react';
export default function Reports() {
  const { user } = useAuth();
  const [tab, setTab] = useState(user.role === 'CASHIER' ? 'sales' : 'stock'),
    [data, setData] = useState([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState('');
  const allTabs = [
    ['stock', 'Stock Report'],
    ['expiry', 'Expiry Report'],
    ['sales', 'Sales Report'],
    ['audit', 'Audit Report'],
  ];
  const tabs = user.role === 'CASHIER' ? allTabs.filter(([value]) => value === 'sales') : allTabs;
  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const response = await api.get(`/reports/${tab}`);
      setData(Array.isArray(response.data) ? response.data : []);
    } catch (requestError) {
      setData([]);
      setError(requestError.response?.data?.message || 'Unable to load this report.');
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => {
    load();
  }, [tab, user.role]);
  const columns = useMemo(
    () => getReportColumns(data).slice(0, 8),
    [data],
  );
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 className="text-3xl font-bold text-blue-600">Reports</h2>
          <p className="text-slate-500">
            Review pharmacy activity, stock levels, and audit history.
          </p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={load} disabled={loading}>
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
          <button
            className="btn-secondary"
            onClick={() => downloadCSV(data, tab)}
            disabled={!data.length}
          >
            <Download size={16} />
            Export CSV
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {tabs.map(([value, label]) => (
          <button
            key={value}
            className={tab === value ? 'btn-primary' : 'btn-secondary'}
            onClick={() => setTab(value)}
          >
            {label}
          </button>
        ))}
      </div>
      {error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <div className="card p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <FileBarChart size={20} />
          </div>
          <div>
            <h3 className="font-bold">{tabs.find(([value]) => value === tab)?.[1]}</h3>
            <p className="text-sm text-slate-500">{data.length} record(s)</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                {columns.map((column) => (
                  <th className="px-3 py-3 text-left capitalize" key={column}>
                    {column.replace(/([A-Z])/g, ' $1')}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    className="p-8 text-center text-slate-400"
                    colSpan={Math.max(columns.length, 1)}
                  >
                    Loading report...
                  </td>
                </tr>
              ) : (
                data.map((row, index) => (
                  <tr className="border-t" key={row._id || index}>
                    {columns.map((column) => (
                      <td className="px-3 py-3" key={column}>
                        {tab === 'audit' && column === 'user'
                          ? formatAuditUser(row.user)
                          : formatReportValue(row[column], column)}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
          {!loading && !data.length && (
            <div className="p-8 text-center text-slate-400">No data available.</div>
          )}
        </div>
      </div>
    </div>
  );
}
function formatAuditUser(user) {
  if (!user || typeof user !== 'object') return '—';
  return (
    <div>
      <div className="font-medium">{user.name || '—'}</div>
      {user.role && <div className="text-xs text-slate-500">{user.role}</div>}
    </div>
  );
}
const reportDateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Colombo',
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});
const reportTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Asia/Colombo',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
const dateOnlyField = /date$/i;
const timestampField = /(?:at|time|timestamp)$/i;
const isoDateValue = /^\d{4}-\d{2}-\d{2}(?:$|T)/;

function formatReportValue(value, field = '') {
  if (value === null || value === undefined || value === '') return '—';
  if (field === 'supplier' && typeof value === 'object') {
    return Array.isArray(value)
      ? value.map((supplier) => supplier?.name).filter(Boolean).join(', ') || '—'
      : value.name || '—';
  }
  const isDateField = dateOnlyField.test(field) || timestampField.test(field);
  const isIsoDate = typeof value === 'string' && isoDateValue.test(value);
  if (value instanceof Date || isDateField || isIsoDate) {
    const dateOnly = dateOnlyField.test(field) || (isIsoDate && !value.includes('T'));
    const date = parseReportDate(value, dateOnly);
    if (!date) return '—';
    const formattedDate = reportDateFormatter.format(date);
    return dateOnly
      ? formattedDate
      : `${formattedDate}, ${reportTimeFormatter.format(date)}`;
  }
  if (typeof value === 'object') return JSON.stringify(value);
  if (typeof value === 'number') return value.toLocaleString();
  return String(value);
}

function parseReportDate(value, dateOnly) {
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;
  if (typeof value !== 'string' || !isoDateValue.test(value)) return null;

  const datePart = value.slice(0, 10);
  const [year, month, day] = datePart.split('-').map(Number);
  const calendarDate = new Date(Date.UTC(year, month - 1, day));
  if (
    calendarDate.getUTCFullYear() !== year ||
    calendarDate.getUTCMonth() !== month - 1 ||
    calendarDate.getUTCDate() !== day
  ) {
    return null;
  }
  if (dateOnly) return new Date(Date.UTC(year, month - 1, day, 12));

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function downloadCSV(rows, name) {
  if (!rows.length) return;
  const keys = getReportColumns(rows);
  const csv = [
    keys.join(','),
    ...rows.map((r) =>
      keys
        .map((k) => `"${String(formatReportValue(r[k], k)).replaceAll('"', '""')}"`)
        .join(','),
    ),
  ].join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  a.download = `${name}-report.csv`;
  a.click();
}

function getReportColumns(rows) {
  return Object.keys(rows[0] || {})
    .filter((key) => !['_id', '__v'].includes(key))
    .filter(
      (key) =>
        key !== 'branch' ||
        rows.some((row) => row.branch !== null && row.branch !== undefined && row.branch !== ''),
    );
}
