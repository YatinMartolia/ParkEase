import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRightLeft, ParkingSquare, Car, CheckCircle2, Clock } from 'lucide-react';
import { api } from '../lib/api';

export function StaffDashboard() {
  const [stats, setStats] = useState<any>(null);
  const [activeSessions, setActiveSessions] = useState<any[]>([]);

  useEffect(() => {
    Promise.all([api.get('/dashboard/admin'), api.get('/sessions?status=ACTIVE')]).then(
      ([dashRes, sessRes]) => {
        setStats(dashRes.data.stats);
        setActiveSessions(sessRes.data.sessions);
      }
    );
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Staff Gate Console</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage vehicle entries, exits, and live parking slots</p>
        </div>
        <Link
          to="/entry-exit"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm"
        >
          <ArrowRightLeft className="w-4 h-4" /> Open Entry / Exit Gate
        </Link>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Available</p>
            <p className="text-2xl font-bold mt-1">{stats.availableSlots}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 flex items-center gap-1.5"><Car className="w-3.5 h-3.5 text-red-500" /> Occupied</p>
            <p className="text-2xl font-bold mt-1">{stats.occupiedSlots}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 flex items-center gap-1.5"><ParkingSquare className="w-3.5 h-3.5 text-amber-500" /> Reserved</p>
            <p className="text-2xl font-bold mt-1">{stats.reservedSlots}</p>
          </div>
          <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-blue-500" /> Active Sessions</p>
            <p className="text-2xl font-bold mt-1">{stats.activeSessions}</p>
          </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5">
        <h3 className="text-base font-semibold mb-4">Currently Parked Vehicles ({activeSessions.length})</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-3">Ticket</th>
                <th className="py-2.5 px-3">Registration</th>
                <th className="py-2.5 px-3">Owner</th>
                <th className="py-2.5 px-3">Slot</th>
                <th className="py-2.5 px-3">Entry Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {activeSessions.map((s) => (
                <tr key={s.id}>
                  <td className="py-2.5 px-3 font-mono text-xs">{s.ticketCode}</td>
                  <td className="py-2.5 px-3 font-semibold">{s.vehicle.registrationNumber}</td>
                  <td className="py-2.5 px-3">{s.vehicle.ownerName}</td>
                  <td className="py-2.5 px-3">
                    <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300 text-xs font-medium">
                      {s.slot.slotNumber}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-slate-500">{new Date(s.entryTime).toLocaleString()}</td>
                </tr>
              ))}
              {activeSessions.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">No active parking sessions</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
