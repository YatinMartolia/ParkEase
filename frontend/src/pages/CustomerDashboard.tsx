import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Car, CalendarClock, ParkingSquare, Receipt, Printer } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export function CustomerDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<any>(null);

  useEffect(() => {
    api.get('/dashboard/customer').then((res) => setData(res.data));
  }, []);

  if (!data) return <div className="p-8 text-center text-slate-500">Loading your dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Welcome, {user?.name}</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">{user?.email} • {user?.phone || 'No phone'}</p>
        </div>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
        >
          <CalendarClock className="w-4 h-4" /> Book a Parking Slot
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 flex items-center gap-1.5"><Car className="w-3.5 h-3.5 text-blue-500" /> My Vehicles</p>
          <p className="text-2xl font-bold mt-1">{data.vehicles.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 flex items-center gap-1.5"><ParkingSquare className="w-3.5 h-3.5 text-emerald-500" /> Available Slots</p>
          <p className="text-2xl font-bold mt-1">{data.availableSlotsCount}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5 text-amber-500" /> My Bookings</p>
          <p className="text-2xl font-bold mt-1">{data.bookings.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
          <p className="text-xs text-slate-500 flex items-center gap-1.5"><Receipt className="w-3.5 h-3.5 text-indigo-500" /> Payments</p>
          <p className="text-2xl font-bold mt-1">{data.payments.length}</p>
        </div>
      </div>

      {/* Active Sessions */}
      {data.activeSessions.length > 0 && (
        <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-blue-900 dark:text-blue-200 mb-3">Active Parking Sessions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.activeSessions.map((s: any) => (
              <div key={s.id} className="bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-blue-100 dark:border-blue-900 flex justify-between items-center">
                <div>
                  <p className="font-semibold">{s.vehicle.registrationNumber}</p>
                  <p className="text-xs text-slate-500">Slot {s.slot.slotNumber} • {s.slot.floor.area.name}</p>
                </div>
                <span className="text-xs font-mono bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 px-2 py-1 rounded">
                  {s.ticketCode}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment History & Receipts */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-base font-semibold mb-4">Payment History & Receipts</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Receipt #</th>
                <th className="py-2.5 px-3">Vehicle</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3">Amount</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.payments.map((p: any) => (
                <tr key={p.id}>
                  <td className="py-2.5 px-3 font-mono text-xs">{p.receiptNumber}</td>
                  <td className="py-2.5 px-3 font-medium">{p.session.vehicle.registrationNumber}</td>
                  <td className="py-2.5 px-3">{p.method}</td>
                  <td className="py-2.5 px-3 font-semibold text-emerald-600">₹{p.amount}</td>
                  <td className="py-2.5 px-3 text-slate-500">{new Date(p.paidAt).toLocaleDateString()}</td>
                  <td className="py-2.5 px-3">
                    <button
                      onClick={() => setSelectedReceipt(p)}
                      className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" /> Receipt
                    </button>
                  </td>
                </tr>
              ))}
              {data.payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-slate-500">No payments yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800">
            <div className="text-center border-b border-slate-200 dark:border-slate-800 pb-3">
              <h4 className="font-bold text-lg">ParkEase Receipt</h4>
              <p className="text-xs text-slate-500 font-mono">{selectedReceipt.receiptNumber}</p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Vehicle</span><span className="font-semibold">{selectedReceipt.session.vehicle.registrationNumber}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Slot</span><span>{selectedReceipt.session.slot.slotNumber}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Method</span><span>{selectedReceipt.method}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Paid At</span><span>{new Date(selectedReceipt.paidAt).toLocaleString()}</span></div>
              <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800 text-base font-bold">
                <span>Total Paid</span><span className="text-emerald-600">₹{selectedReceipt.amount}</span>
              </div>
            </div>
            <div className="flex gap-2 no-print">
              <button onClick={() => window.print()} className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-sm font-medium">Print / Save PDF</button>
              <button onClick={() => setSelectedReceipt(null)} className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
