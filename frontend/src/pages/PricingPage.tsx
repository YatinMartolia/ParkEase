import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';

export function PricingPage() {
  const { showToast } = useToast();
  const [rules, setRules] = useState<any[]>([]);

  useEffect(() => {
    api.get('/pricing').then((res) => setRules(res.data.rules));
  }, []);

  const updateRule = (idx: number, field: string, value: number) => {
    setRules((prev) => prev.map((r, i) => (i === idx ? { ...r, [field]: value } : r)));
  };

  const saveRule = async (rule: any) => {
    try {
      await api.put(`/pricing/${rule.vehicleType}`, {
        hourlyRate: Number(rule.hourlyRate),
        dailyRate: Number(rule.dailyRate),
        gracePeriodMins: Number(rule.gracePeriodMins),
      });
      showToast(`Updated pricing for ${rule.vehicleType}`);
    } catch {
      showToast('Failed to update pricing', 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold">Pricing & Billing Rules</h2>
        <p className="text-sm text-stone-500 dark:text-stone-400">Configure hourly rates, daily caps, and grace periods</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {rules.map((r, idx) => (
          <div key={r.vehicleType} className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 p-5 space-y-4">
            <h3 className="font-bold text-base text-teal-600 dark:text-teal-400">{r.vehicleType.replace('_', ' ')}</h3>
            <div>
              <label className="block text-xs font-medium text-stone-500 mb-1">Hourly Rate (₹)</label>
              <input
                type="number"
                value={r.hourlyRate}
                onChange={(e) => updateRule(idx, 'hourlyRate', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-500 mb-1">Daily Rate Cap (₹)</label>
              <input
                type="number"
                value={r.dailyRate}
                onChange={(e) => updateRule(idx, 'dailyRate', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-stone-500 mb-1">Grace Period (mins)</label>
              <input
                type="number"
                value={r.gracePeriodMins}
                onChange={(e) => updateRule(idx, 'gracePeriodMins', Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm"
              />
            </div>
            <button
              onClick={() => saveRule(r)}
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" /> Save Rule
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
