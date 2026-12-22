import React, { useEffect, useState } from 'react';
import {
  ParkingSquare,
  CheckCircle2,
  Car,
  CalendarClock,
  Activity,
  IndianRupee,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { api } from '../lib/api';

export function AdminDashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/dashboard/admin')
      .then((res) => setData(res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="p-8 text-center text-slate-500">Loading dashboard...</div>;
  if (!data) return null;

  const { stats, revenueChart, occupancyChart, recentEntries, recentExits, recentBookings } = data;

  const cards = [
    { label: 'Total Slots', value: stats.totalSlots, icon: ParkingSquare, color: 'text-blue-600 bg-blue-50 dark:bg-blue-950' },
    { label: 'Available Slots', value: stats.availableSlots, icon: CheckCircle2, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950' },
    { label: 'Occupied Slots', value: stats.occupiedSlots, icon: Car, color: 'text-red-600 bg-red-50 dark:bg-red-950' },
    { label: 'Reserved Slots', value: stats.reservedSlots, icon: CalendarClock, color: 'text-amber-600 bg-amber-50 dark:bg-amber-950' },
    { label: 'Total Vehicles', value: stats.totalVehicles, icon: Car, color: 'text-indigo-600 bg-indigo-50 dark:bg-indigo-950' },
    { label: 'Active Sessions', value: stats.activeSessions, icon: Activity, color: 'text-cyan-600 bg-cyan-50 dark:bg-cyan-950' },
    { label: "Today's Revenue", value: `₹${stats.todayRevenue.toFixed(0)}`, icon: IndianRupee, color: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-950' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Admin Dashboard</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Real-time overview of ParkEase operations</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div
              key={c.label}
              className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-3.5"
            >
              <div className={`p-3 rounded-xl ${c.color}`}>
                <Icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">{c.label}</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">{c.value}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-semibold mb-4">7-Day Revenue (₹)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenueChart}>
                <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                <YAxis stroke="#94a3b8" fontSize={12} />
                <Tooltip />
                <Bar dataKey="revenue" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-semibold mb-4">Slot Occupancy</h3>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={occupancyChart} dataKey="value" nameKey="name" innerRadius={45} outerRadius={75} paddingAngle={3}>
                  {occupancyChart.map((entry: any) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs mt-2">
            {occupancyChart.map((o: any) => (
              <div key={o.name} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: o.color }} />
                <span className="text-slate-600 dark:text-slate-300">{o.name}: {o.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Recent Entries</h3>
          <div className="space-y-2.5">
            {recentEntries.map((s: any) => (
              <div key={s.id} className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                <div>
                  <p className="font-medium">{s.vehicle.registrationNumber}</p>
                  <p className="text-xs text-slate-500">{s.slot.slotNumber} • {s.vehicle.vehicleType}</p>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                  {s.status}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Recent Exits</h3>
          <div className="space-y-2.5">
            {recentExits.map((s: any) => (
              <div key={s.id} className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                <div>
                  <p className="font-medium">{s.vehicle.registrationNumber}</p>
                  <p className="text-xs text-slate-500">{s.durationMin} mins • {s.payment?.method}</p>
                </div>
                <span className="font-semibold text-emerald-600">₹{s.totalAmount}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="text-sm font-semibold mb-3">Recent Bookings</h3>
          <div className="space-y-2.5">
            {recentBookings.map((b: any) => (
              <div key={b.id} className="flex justify-between items-center text-sm border-b border-slate-100 dark:border-slate-800 pb-2">
                <div>
                  <p className="font-medium">{b.vehicle.registrationNumber}</p>
                  <p className="text-xs text-slate-500">{b.slot.slotNumber} • {b.user.name}</p>
                </div>
                <span className="text-xs px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  {b.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
