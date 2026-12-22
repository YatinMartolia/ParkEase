import React, { useEffect, useState } from 'react';
import { CalendarClock, XCircle, Plus } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function BookingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [bookings, setBookings] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [slots, setSlots] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);

  const toLocalInput = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}T${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const now = new Date();
  const defaultStart = toLocalInput(new Date(now.getTime() + 30 * 60000));
  const defaultEnd = toLocalInput(new Date(now.getTime() + 150 * 60000));

  const [form, setForm] = useState({
    vehicleId: 0,
    slotId: 0,
    startTime: defaultStart,
    endTime: defaultEnd,
  });

  const loadAll = () => {
    api.get('/bookings').then((res) => setBookings(res.data.bookings));
    api.get('/vehicles').then((res) => {
      setVehicles(res.data.vehicles);
      if (res.data.vehicles[0]) setForm((f) => ({ ...f, vehicleId: res.data.vehicles[0].id }));
    });
    api.get('/parking/layout?status=AVAILABLE').then((res) => {
      const avail = res.data.areas.flatMap((a: any) =>
        a.floors.flatMap((f: any) => f.slots.map((s: any) => ({ ...s, areaName: a.name })))
      );
      setSlots(avail);
      if (avail[0]) setForm((f) => ({ ...f, slotId: avail[0].id }));
    });
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/bookings', form);
      showToast('Booking confirmed!');
      setShowModal(false);
      loadAll();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Booking failed', 'error');
    }
  };

  const handleCancel = async (id: number) => {
    try {
      await api.patch(`/bookings/${id}/cancel`);
      showToast('Booking cancelled');
      loadAll();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to cancel', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Bookings & Reservations</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400">Reserve parking slots in advance with overlap protection</p>
        </div>
        {user?.role === 'CUSTOMER' && (
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" /> New Booking
          </button>
        )}
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-stone-500 uppercase bg-stone-50 dark:bg-stone-800/50 border-b border-stone-200 dark:border-stone-800">
              <tr>
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4">Slot</th>
                <th className="py-3 px-4">Time Window</th>
                <th className="py-3 px-4">Amount</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td className="py-3 px-4 font-mono text-xs">{b.bookingCode}</td>
                  <td className="py-3 px-4 font-semibold">{b.vehicle.registrationNumber}</td>
                  <td className="py-3 px-4">{b.slot.slotNumber}</td>
                  <td className="py-3 px-4 text-xs text-stone-500">
                    {new Date(b.startTime).toLocaleString()} → {new Date(b.endTime).toLocaleString()}
                  </td>
                  <td className="py-3 px-4 font-semibold">₹{b.totalAmount}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                      b.status === 'CONFIRMED'
                        ? 'bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                        : 'bg-stone-100 text-stone-600 dark:bg-stone-800 dark:text-stone-400'
                    }`}>
                      {b.status}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {b.status === 'CONFIRMED' && (
                      <button
                        onClick={() => handleCancel(b.id)}
                        className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" /> Cancel
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {bookings.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-stone-500">
                    <CalendarClock className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No bookings found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleBook} className="bg-white dark:bg-stone-900 rounded-2xl max-w-md w-full p-6 space-y-4 border border-stone-200 dark:border-stone-800">
            <h3 className="text-lg font-bold">Book a Parking Slot</h3>
            <div>
              <label className="block text-xs font-medium mb-1">Select Vehicle</label>
              <select
                value={form.vehicleId}
                onChange={(e) => setForm({ ...form, vehicleId: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>{v.registrationNumber} ({v.vehicleType})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Select Available Slot</label>
              <select
                value={form.slotId}
                onChange={(e) => setForm({ ...form, slotId: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              >
                {slots.map((s) => (
                  <option key={s.id} value={s.id}>{s.slotNumber} ({s.category}) — {s.areaName}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Start Time</label>
                <input type="datetime-local" required value={form.startTime} onChange={(e) => setForm({ ...form, startTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">End Time</label>
                <input type="datetime-local" required value={form.endTime} onChange={(e) => setForm({ ...form, endTime: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
              </div>
            </div>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold">Confirm Booking</button>
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
