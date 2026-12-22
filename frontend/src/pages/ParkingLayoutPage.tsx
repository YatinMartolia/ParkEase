import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Wrench, CheckCircle2, Car, Zap, Bike } from 'lucide-react';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';

export function ParkingLayoutPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [areas, setAreas] = useState<any[]>([]);
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [showAddSlot, setShowAddSlot] = useState(false);
  const [newSlot, setNewSlot] = useState({ slotNumber: '', category: 'FOUR_WHEELER', floorId: 0 });

  const loadLayout = () => {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (status) params.append('status', status);
    api.get(`/parking/layout?${params.toString()}`).then((res) => {
      setAreas(res.data.areas);
      if (res.data.areas[0]?.floors[0] && newSlot.floorId === 0) {
        setNewSlot((prev) => ({ ...prev, floorId: res.data.areas[0].floors[0].id }));
      }
    });
  };

  useEffect(() => {
    loadLayout();
  }, [category, status]);

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/parking/slots', newSlot);
      showToast('Parking slot added');
      setShowAddSlot(false);
      setNewSlot((prev) => ({ ...prev, slotNumber: '' }));
      loadLayout();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to add slot', 'error');
    }
  };

  const toggleMaintenance = async (slot: any) => {
    if (slot.status === 'OCCUPIED') return;
    const nextStatus = slot.status === 'MAINTENANCE' ? 'AVAILABLE' : 'MAINTENANCE';
    try {
      await api.patch(`/parking/slots/${slot.id}`, { status: nextStatus });
      showToast(`Slot ${slot.slotNumber} marked ${nextStatus}`);
      loadLayout();
    } catch {
      showToast('Failed to update slot', 'error');
    }
  };

  const deleteSlot = async (slot: any) => {
    try {
      await api.delete(`/parking/slots/${slot.id}`);
      showToast(`Slot ${slot.slotNumber} deleted`);
      loadLayout();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Cannot delete slot', 'error');
    }
  };

  const statusColors: Record<string, string> = {
    AVAILABLE: 'bg-emerald-50 border-emerald-300 text-emerald-800 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-300',
    OCCUPIED: 'bg-red-50 border-red-300 text-red-800 dark:bg-red-950/60 dark:border-red-700 dark:text-red-300',
    RESERVED: 'bg-amber-50 border-amber-300 text-amber-800 dark:bg-amber-950/60 dark:border-amber-700 dark:text-amber-300',
    MAINTENANCE: 'bg-slate-100 border-slate-300 text-slate-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-400',
  };

  const CategoryIcon = ({ cat }: { cat: string }) => {
    if (cat === 'TWO_WHEELER') return <Bike className="w-4 h-4" />;
    if (cat === 'EV') return <Zap className="w-4 h-4 text-emerald-500" />;
    return <Car className="w-4 h-4" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold">Interactive Parking Layout</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Live visual map of all parking areas, floors, and slots</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="">All Categories</option>
            <option value="TWO_WHEELER">Two Wheeler</option>
            <option value="FOUR_WHEELER">Four Wheeler</option>
            <option value="EV">EV</option>
          </select>

          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="AVAILABLE">Available</option>
            <option value="OCCUPIED">Occupied</option>
            <option value="RESERVED">Reserved</option>
            <option value="MAINTENANCE">Maintenance</option>
          </select>

          {user?.role === 'ADMIN' && (
            <button
              onClick={() => setShowAddSlot(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium"
            >
              <Plus className="w-4 h-4" /> Add Slot
            </button>
          )}
        </div>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-4 text-xs font-medium">
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-emerald-500" /> Available</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-red-500" /> Occupied</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-amber-500" /> Reserved</span>
        <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded bg-slate-500" /> Maintenance</span>
      </div>

      {areas.map((area) => (
        <div key={area.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-5">
          <div>
            <h3 className="text-lg font-bold">{area.name}</h3>
            <p className="text-xs text-slate-500">{area.description} • {area.address}</p>
          </div>

          {area.floors.map((floor: any) => (
            <div key={floor.id} className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-600 dark:text-slate-300 border-b border-slate-100 dark:border-slate-800 pb-1.5">
                {floor.name} ({floor.slots.length} slots)
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
                {floor.slots.map((slot: any) => (
                  <div
                    key={slot.id}
                    className={`p-3 rounded-xl border-2 transition-all ${statusColors[slot.status]}`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="font-bold text-sm">{slot.slotNumber}</span>
                      <CategoryIcon cat={slot.category} />
                    </div>
                    <p className="text-[11px] font-medium uppercase tracking-wide">{slot.status}</p>
                    {slot.parkingSessions?.[0] && (
                      <p className="text-[11px] font-mono mt-1 truncate">
                        {slot.parkingSessions[0].vehicle.registrationNumber}
                      </p>
                    )}
                    {user?.role === 'ADMIN' && slot.status !== 'OCCUPIED' && (
                      <div className="flex items-center gap-1.5 mt-2 pt-2 border-t border-current/15">
                        <button
                          onClick={() => toggleMaintenance(slot)}
                          title="Toggle Maintenance"
                          className="p-1 rounded hover:bg-black/10"
                        >
                          {slot.status === 'MAINTENANCE' ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Wrench className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          onClick={() => deleteSlot(slot)}
                          title="Delete Slot"
                          className="p-1 rounded hover:bg-red-500/20 text-red-600 dark:text-red-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ))}

      {showAddSlot && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleAddSlot} className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 dark:border-slate-800">
            <h3 className="text-lg font-bold">Add Parking Slot</h3>
            <div>
              <label className="block text-xs font-medium mb-1">Floor</label>
              <select
                value={newSlot.floorId}
                onChange={(e) => setNewSlot({ ...newSlot, floorId: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                {areas.flatMap((a) =>
                  a.floors.map((f: any) => (
                    <option key={f.id} value={f.id}>{a.name} — {f.name}</option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Slot Number</label>
              <input
                type="text"
                required
                placeholder="e.g. F1-4W-11"
                value={newSlot.slotNumber}
                onChange={(e) => setNewSlot({ ...newSlot, slotNumber: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={newSlot.category}
                onChange={(e) => setNewSlot({ ...newSlot, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
              >
                <option value="TWO_WHEELER">Two Wheeler</option>
                <option value="FOUR_WHEELER">Four Wheeler</option>
                <option value="EV">EV</option>
              </select>
            </div>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 py-2 rounded-xl bg-blue-600 text-white text-sm font-semibold">Save Slot</button>
              <button type="button" onClick={() => setShowAddSlot(false)} className="flex-1 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
