import React, { useEffect, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { api } from '../lib/api';

export function ReportsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get('/reports/summary').then((res) => setData(res.data));
  }, []);

  const downloadCsv = async () => {
    const res = await api.get('/reports/export/csv', { responseType: 'blob' });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'parkease-revenue-report.csv');
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  if (!data) return <div className="p-8 text-center text-stone-500">Loading reports...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Reports & Analytics</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400">Revenue summaries, vehicle activity, and staff logs</p>
        </div>
        <div className="flex gap-2 no-print">
          <button
            onClick={downloadCsv}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
          >
            <Download className="w-4 h-4" /> Export CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-stone-950 text-sm font-semibold"
          >
            <Printer className="w-4 h-4" /> Export PDF / Print
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800">
          <p className="text-xs text-stone-500">Daily Revenue</p>
          <p className="text-2xl font-bold text-teal-600 mt-1">₹{data.revenue.daily.amount.toFixed(0)}</p>
          <p className="text-xs text-stone-400 mt-1">{data.revenue.daily.count} transactions</p>
        </div>
        <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800">
          <p className="text-xs text-stone-500">Weekly Revenue</p>
          <p className="text-2xl font-bold text-amber-600 mt-1">₹{data.revenue.weekly.amount.toFixed(0)}</p>
          <p className="text-xs text-stone-400 mt-1">{data.revenue.weekly.count} transactions</p>
        </div>
        <div className="bg-white dark:bg-stone-900 p-5 rounded-2xl border border-stone-200 dark:border-stone-800">
          <p className="text-xs text-stone-500">Monthly Revenue</p>
          <p className="text-2xl font-bold text-teal-800 dark:text-teal-300 mt-1">₹{data.revenue.monthly.amount.toFixed(0)}</p>
          <p className="text-xs text-stone-400 mt-1">{data.revenue.monthly.count} transactions</p>
        </div>
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5">
        <h3 className="text-base font-semibold mb-4">Staff Activity Log</h3>
        <div className="space-y-2.5">
          {data.staffLogs.map((log: any) => (
            <div key={log.id} className="flex justify-between items-center text-sm border-b border-stone-100 dark:border-stone-800 pb-2">
              <div>
                <span className="font-semibold">{log.staff.name}</span>
                <span className="mx-2 text-xs px-2 py-0.5 rounded bg-stone-100 dark:bg-stone-800 font-mono">{log.action}</span>
                <span className="text-stone-600 dark:text-stone-300">{log.details}</span>
              </div>
              <span className="text-xs text-stone-400">{new Date(log.createdAt).toLocaleString()}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
