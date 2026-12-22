import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Car } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';

export function VehiclesPage() {
  const { showToast } = useToast();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [q, setQ] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    registrationNumber: '',
    brand: '',
    model: '',
    color: '',
    vehicleType: 'FOUR_WHEELER',
    ownerName: '',
    ownerPhone: '',
  });

  const loadVehicles = () => {
    api.get(`/vehicles${q ? `?q=${encodeURIComponent(q)}` : ''}`).then((res) => setVehicles(res.data.vehicles));
  };

  useEffect(() => {
    loadVehicles();
  }, [q]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/vehicles', form);
      showToast('Vehicle registered successfully');
      setShowModal(false);
      setForm({
        registrationNumber: '',
        brand: '',
        model: '',
        color: '',
        vehicleType: 'FOUR_WHEELER',
        ownerName: '',
        ownerPhone: '',
      });
      loadVehicles();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to register vehicle', 'error');
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`/vehicles/${id}`);
      showToast('Vehicle deleted');
      loadVehicles();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Cannot delete vehicle', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Vehicles</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400">Manage registered vehicles and view parking history</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
        >
          <Plus className="w-4 h-4" /> Register Vehicle
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-3 text-stone-400" />
        <input
          type="text"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by registration number, owner, or brand..."
          className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-stone-200 dark:border-stone-800 bg-white dark:bg-stone-900 text-sm"
        />
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-stone-500 uppercase bg-stone-50 dark:bg-stone-800/50 border-b border-stone-200 dark:border-stone-800">
              <tr>
                <th className="py-3 px-4">Registration</th>
                <th className="py-3 px-4">Vehicle</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-4">Sessions</th>
                <th className="py-3 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td className="py-3 px-4 font-bold font-mono">{v.registrationNumber}</td>
                  <td className="py-3 px-4">{v.brand} {v.model} ({v.color})</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 text-xs font-medium">
                      {v.vehicleType}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium">{v.ownerName}</p>
                    <p className="text-xs text-stone-500">{v.ownerPhone}</p>
                  </td>
                  <td className="py-3 px-4 text-stone-500">{v.parkingSessions?.length || 0}</td>
                  <td className="py-3 px-4">
                    <button
                      onClick={() => handleDelete(v.id)}
                      className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 dark:hover:bg-red-950"
                      title="Delete Vehicle"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
              {vehicles.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-stone-500">
                    <Car className="w-8 h-8 mx-auto mb-2 opacity-30" />
                    No vehicles found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white dark:bg-stone-900 rounded-2xl max-w-md w-full p-6 space-y-3.5 border border-stone-200 dark:border-stone-800">
            <h3 className="text-lg font-bold">Register Vehicle</h3>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium mb-1">Registration #</label>
                <input required value={form.registrationNumber} onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })} placeholder="MH12AB1234" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Type</label>
                <select value={form.vehicleType} onChange={(e) => setForm({ ...form, vehicleType: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm">
                  <option value="TWO_WHEELER">Two Wheeler</option>
                  <option value="FOUR_WHEELER">Four Wheeler</option>
                  <option value="EV">EV</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Brand</label>
                <input required value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })} placeholder="Hyundai" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Model</label>
                <input required value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} placeholder="Creta" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Color</label>
                <input required value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} placeholder="White" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1">Owner Name</label>
                <input required value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} placeholder="Vikram Patel" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Owner Phone</label>
              <input required value={form.ownerPhone} onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })} placeholder="9876543210" className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
            </div>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold">Register</button>
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
