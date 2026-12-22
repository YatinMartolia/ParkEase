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

  if (!data) return <div className="p-8 text-center text-stone-500">Loading your dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Welcome, {user?.name}</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400">{user?.email} • {user?.phone || 'No phone'}</p>
        </div>
        <Link
          to="/bookings"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold shadow-sm"
        >
          <CalendarClock className="w-4 h-4" /> Book a Parking Slot
        </Link>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800">
          <p className="text-xs text-stone-500 flex items-center gap-1.5"><Car className="w-3.5 h-3.5 text-teal-500" /> My Vehicles</p>
          <p className="text-2xl font-bold mt-1">{data.vehicles.length}</p>
        </div>
        <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800">
          <p className="text-xs text-stone-500 flex items-center gap-1.5"><ParkingSquare className="w-3.5 h-3.5 text-teal-500" /> Available Slots</p>
          <p className="text-2xl font-bold mt-1">{data.availableSlotsCount}</p>
        </div>
        <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800">
          <p className="text-xs text-stone-500 flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5 text-amber-500" /> My Bookings</p>
          <p className="text-2xl font-bold mt-1">{data.bookings.length}</p>
        </div>
        <div className="bg-white dark:bg-stone-900 p-4 rounded-2xl border border-stone-200 dark:border-stone-800">
          <p className="text-xs text-stone-500 flex items-center gap-1.5"><Receipt className="w-3.5 h-3.5 text-amber-500" /> Payments</p>
          <p className="text-2xl font-bold mt-1">{data.payments.length}</p>
        </div>
      </div>

      {/* Active Sessions */}
      {data.activeSessions.length > 0 && (
        <div className="bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 rounded-2xl p-5">
          <h3 className="text-sm font-semibold text-teal-900 dark:text-teal-200 mb-3">Active Parking Sessions</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {data.activeSessions.map((s: any) => (
              <div key={s.id} className="bg-white dark:bg-stone-900 p-3.5 rounded-xl border border-teal-100 dark:border-teal-900 flex justify-between items-center">
                <div>
                  <p className="font-semibold">{s.vehicle.registrationNumber}</p>
                  <p className="text-xs text-stone-500">Slot {s.slot.slotNumber} • {s.slot.floor.area.name}</p>
                </div>
                <span className="text-xs font-mono bg-teal-100 dark:bg-teal-900 text-teal-800 dark:text-teal-200 px-2 py-1 rounded">
                  {s.ticketCode}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Payment History & Receipts */}
      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5">
        <h3 className="text-base font-semibold mb-4">Payment History & Receipts</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-stone-500 uppercase border-b border-stone-200 dark:border-stone-800">
              <tr>
                <th className="py-2.5 px-3">Receipt #</th>
                <th className="py-2.5 px-3">Vehicle</th>
                <th className="py-2.5 px-3">Method</th>
                <th className="py-2.5 px-3">Amount</th>
                <th className="py-2.5 px-3">Date</th>
                <th className="py-2.5 px-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {data.payments.map((p: any) => (
                <tr key={p.id}>
                  <td className="py-2.5 px-3 font-mono text-xs">{p.receiptNumber}</td>
                  <td className="py-2.5 px-3 font-medium">{p.session.vehicle.registrationNumber}</td>
                  <td className="py-2.5 px-3">{p.method}</td>
                  <td className="py-2.5 px-3 font-semibold text-teal-600">₹{p.amount}</td>
                  <td className="py-2.5 px-3 text-stone-500">{new Date(p.paidAt).toLocaleDateString()}</td>
                  <td className="py-2.5 px-3">
                    <button
                      onClick={() => setSelectedReceipt(p)}
                      className="text-xs text-teal-600 hover:underline inline-flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" /> Receipt
                    </button>
                  </td>
                </tr>
              ))}
              {data.payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-6 text-center text-stone-500">No payments yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-stone-900 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-stone-200 dark:border-stone-800">
            <div className="text-center border-b border-stone-200 dark:border-stone-800 pb-3">
              <h4 className="font-bold text-lg">ParkEase Receipt</h4>
              <p className="text-xs text-stone-500 font-mono">{selectedReceipt.receiptNumber}</p>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-stone-500">Vehicle</span><span className="font-semibold">{selectedReceipt.session.vehicle.registrationNumber}</span></div>
              <div className="flex justify-between"><span className="text-stone-500">Slot</span><span>{selectedReceipt.session.slot.slotNumber}</span></div>
              <div className="flex justify-between"><span className="text-stone-500">Method</span><span>{selectedReceipt.method}</span></div>
              <div className="flex justify-between"><span className="text-stone-500">Paid At</span><span>{new Date(selectedReceipt.paidAt).toLocaleString()}</span></div>
              <div className="flex justify-between pt-2 border-t border-stone-200 dark:border-stone-800 text-base font-bold">
                <span>Total Paid</span><span className="text-teal-600">₹{selectedReceipt.amount}</span>
              </div>
            </div>
            <div className="flex gap-2 no-print">
              <button onClick={() => window.print()} className="flex-1 py-2 rounded-xl bg-teal-600 text-white text-sm font-medium">Print / Save PDF</button>
              <button onClick={() => setSelectedReceipt(null)} className="flex-1 py-2 rounded-xl bg-stone-100 dark:bg-stone-800 text-sm font-medium">Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
