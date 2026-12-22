import React, { useEffect, useState } from 'react';
import { Search, LogIn, LogOut, Printer, PlusCircle } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';

export function EntryExitPage() {
  const { showToast } = useToast();
  const [regSearch, setRegSearch] = useState('');
  const [vehicle, setVehicle] = useState<any>(null);
  const [notFound, setNotFound] = useState(false);
  const [availableSlots, setAvailableSlots] = useState<any[]>([]);
  const [selectedSlotId, setSelectedSlotId] = useState<number>(0);
  const [billPreview, setBillPreview] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'CARD'>('UPI');
  const [receipt, setReceipt] = useState<any>(null);

  // Quick visitor form
  const [visitor, setVisitor] = useState({
    brand: '',
    model: '',
    color: 'White',
    vehicleType: 'FOUR_WHEELER',
    ownerName: '',
    ownerPhone: '',
  });

  const loadAvailableSlots = () => {
    api.get('/parking/layout?status=AVAILABLE').then((res) => {
      const slots = res.data.areas.flatMap((a: any) =>
        a.floors.flatMap((f: any) =>
          f.slots.map((s: any) => ({ ...s, areaName: a.name, floorName: f.name }))
        )
      );
      setAvailableSlots(slots);
      if (slots[0]) setSelectedSlotId(slots[0].id);
    });
  };

  useEffect(() => {
    loadAvailableSlots();
  }, []);

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!regSearch.trim()) return;
    setVehicle(null);
    setNotFound(false);
    setBillPreview(null);
    setReceipt(null);

    try {
      const res = await api.get(`/vehicles/lookup/${encodeURIComponent(regSearch.trim().toUpperCase())}`);
      const v = res.data.vehicle;
      setVehicle(v);

      if (v.parkingSessions?.length > 0) {
        const activeSession = v.parkingSessions[0];
        const billRes = await api.get(`/sessions/${activeSession.id}/preview-bill`);
        setBillPreview(billRes.data);
      }
    } catch {
      setNotFound(true);
    }
  };

  const handleRegisterVisitor = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.post('/vehicles', {
        registrationNumber: regSearch.trim().toUpperCase(),
        ...visitor,
      });
      setVehicle(res.data.vehicle);
      setNotFound(false);
      showToast('Visitor vehicle registered');
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to register visitor', 'error');
    }
  };

  const handleEntry = async () => {
    if (!vehicle || !selectedSlotId) return;
    try {
      const res = await api.post('/sessions/entry', {
        vehicleId: vehicle.id,
        slotId: selectedSlotId,
      });
      showToast(`Checked in ${vehicle.registrationNumber}`);
      setReceipt({ type: 'ENTRY', session: res.data.session });
      setVehicle(null);
      setRegSearch('');
      loadAvailableSlots();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Entry failed', 'error');
    }
  };

  const handleExit = async () => {
    if (!billPreview?.session) return;
    try {
      const res = await api.post(`/sessions/${billPreview.session.id}/exit`, { paymentMethod });
      showToast(`Checked out ${vehicle.registrationNumber} — ₹${res.data.breakdown.totalAmount}`);
      setReceipt({ type: 'EXIT', ...res.data });
      setVehicle(null);
      setBillPreview(null);
      setRegSearch('');
      loadAvailableSlots();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Exit failed', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h2 className="text-2xl font-bold">Vehicle Entry & Exit Gate</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Search by registration number to check in or check out a vehicle</p>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleLookup} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
          <input
            type="text"
            value={regSearch}
            onChange={(e) => setRegSearch(e.target.value.toUpperCase())}
            placeholder="Enter Registration Number (e.g. MH12AB1234)"
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-mono uppercase"
          />
        </div>
        <button type="submit" className="px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold">
          Lookup
        </button>
      </form>

      {/* Visitor Registration */}
      {notFound && (
        <form onSubmit={handleRegisterVisitor} className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-semibold text-sm">
            <PlusCircle className="w-4 h-4" /> Vehicle "{regSearch}" not found. Register as Visitor:
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input required placeholder="Owner Name" value={visitor.ownerName} onChange={(e) => setVisitor({ ...visitor, ownerName: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <input required placeholder="Owner Phone" value={visitor.ownerPhone} onChange={(e) => setVisitor({ ...visitor, ownerPhone: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <select value={visitor.vehicleType} onChange={(e) => setVisitor({ ...visitor, vehicleType: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm">
              <option value="TWO_WHEELER">Two Wheeler</option>
              <option value="FOUR_WHEELER">Four Wheeler</option>
              <option value="EV">EV</option>
            </select>
            <input required placeholder="Brand (e.g. Maruti)" value={visitor.brand} onChange={(e) => setVisitor({ ...visitor, brand: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <input required placeholder="Model (e.g. Swift)" value={visitor.model} onChange={(e) => setVisitor({ ...visitor, model: e.target.value })} className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm" />
            <button type="submit" className="py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold">
              Save & Continue
            </button>
          </div>
        </form>
      )}

      {/* Vehicle Found: Entry or Exit */}
      {vehicle && !billPreview && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-bold font-mono">{vehicle.registrationNumber}</h3>
              <p className="text-sm text-slate-500">{vehicle.brand} {vehicle.model} ({vehicle.color}) • {vehicle.vehicleType}</p>
              <p className="text-sm mt-1">Owner: <span className="font-medium">{vehicle.ownerName}</span> ({vehicle.ownerPhone})</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300 text-xs font-semibold">
              Ready for Entry
            </span>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Select Available Parking Slot</label>
            <select
              value={selectedSlotId}
              onChange={(e) => setSelectedSlotId(Number(e.target.value))}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"
            >
              {availableSlots.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.slotNumber} ({s.category}) — {s.areaName}, {s.floorName}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleEntry}
            className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" /> Confirm Vehicle Entry & Issue Ticket
          </button>
        </div>
      )}

      {/* Active Session -> Exit & Billing */}
      {vehicle && billPreview && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-5">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-bold font-mono">{vehicle.registrationNumber}</h3>
              <p className="text-sm text-slate-500">Ticket: {billPreview.session.ticketCode} • Slot {billPreview.session.slot.slotNumber}</p>
              <p className="text-sm mt-1">Entry: {new Date(billPreview.session.entryTime).toLocaleString()}</p>
            </div>
            <span className="px-3 py-1 rounded-full bg-red-50 text-red-700 dark:bg-red-950 dark:text-red-300 text-xs font-semibold">
              Active Session
            </span>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-4 space-y-2 text-sm">
            <div className="flex justify-between"><span className="text-slate-500">Duration</span><span className="font-semibold">{billPreview.breakdown.durationMin} mins</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Hourly Rate</span><span>₹{billPreview.breakdown.hourlyRate}/hr</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Grace Period</span><span>{billPreview.breakdown.gracePeriodMins} mins</span></div>
            <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-700 text-lg font-bold">
              <span>Total Payable</span><span className="text-emerald-600">₹{billPreview.breakdown.totalAmount}</span>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Payment Method</label>
            <div className="grid grid-cols-3 gap-2">
              {(['CASH', 'UPI', 'CARD'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPaymentMethod(m)}
                  className={`py-2.5 rounded-xl border text-sm font-semibold transition-colors ${
                    paymentMethod === m
                      ? 'bg-blue-600 border-blue-600 text-white'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleExit}
            className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm inline-flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" /> Collect ₹{billPreview.breakdown.totalAmount} & Release Slot
          </button>
        </div>
      )}

      {/* Receipt */}
      {receipt && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 p-6 max-w-md mx-auto space-y-3">
          <div className="text-center border-b border-slate-200 dark:border-slate-800 pb-3">
            <h4 className="font-bold text-lg">ParkEase {receipt.type === 'ENTRY' ? 'Entry Ticket' : 'Payment Receipt'}</h4>
            <p className="text-xs font-mono text-slate-500">
              {receipt.type === 'ENTRY' ? receipt.session.ticketCode : receipt.payment.receiptNumber}
            </p>
          </div>
          <div className="text-sm space-y-1.5">
            <div className="flex justify-between"><span className="text-slate-500">Vehicle</span><span className="font-bold">{receipt.session.vehicle.registrationNumber}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Slot</span><span>{receipt.session.slot.slotNumber}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Entry</span><span>{new Date(receipt.session.entryTime).toLocaleString()}</span></div>
            {receipt.type === 'EXIT' && (
              <>
                <div className="flex justify-between"><span className="text-slate-500">Exit</span><span>{new Date(receipt.session.exitTime).toLocaleString()}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Method</span><span>{receipt.payment.method}</span></div>
                <div className="flex justify-between pt-2 border-t font-bold text-base">
                  <span>Paid</span><span className="text-emerald-600">₹{receipt.payment.amount}</span>
                </div>
              </>
            )}
          </div>
          <button
            onClick={() => window.print()}
            className="w-full py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-medium inline-flex items-center justify-center gap-2 no-print"
          >
            <Printer className="w-4 h-4" /> Print Receipt
          </button>
        </div>
      )}
    </div>
  );
}
