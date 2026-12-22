import React, { useEffect, useState } from 'react';
import { UserPlus } from 'lucide-react';
import { api } from '../lib/api';
import { useToast } from '../context/ToastContext';

export function UsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', role: 'STAFF' });

  const loadUsers = () => {
    api.get('/users').then((res) => setUsers(res.data.users));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/users', form);
      showToast('User created');
      setShowModal(false);
      setForm({ name: '', email: '', phone: '', password: '', role: 'STAFF' });
      loadUsers();
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Failed to create user', 'error');
    }
  };

  const toggleActive = async (id: number) => {
    await api.patch(`/users/${id}/toggle`);
    loadUsers();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Staff & Users</h2>
          <p className="text-sm text-stone-500 dark:text-stone-400">Create Parking Staff or Admin accounts and manage access</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold"
        >
          <UserPlus className="w-4 h-4" /> Add Staff / User
        </button>
      </div>

      <div className="bg-white dark:bg-stone-900 rounded-2xl border border-stone-200 dark:border-stone-800 overflow-hidden">
        <table className="w-full text-sm text-left">
          <thead className="text-xs text-stone-500 uppercase bg-stone-50 dark:bg-stone-800/50 border-b border-stone-200 dark:border-stone-800">
            <tr>
              <th className="py-3 px-4">Name</th>
              <th className="py-3 px-4">Email</th>
              <th className="py-3 px-4">Role</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
            {users.map((u) => (
              <tr key={u.id}>
                <td className="py-3 px-4 font-medium">{u.name}</td>
                <td className="py-3 px-4 text-stone-500">{u.email}</td>
                <td className="py-3 px-4">
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300 text-xs font-semibold">
                    {u.role}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <span className={`text-xs font-semibold ${u.isActive ? 'text-teal-600' : 'text-red-500'}`}>
                    {u.isActive ? 'Active' : 'Disabled'}
                  </span>
                </td>
                <td className="py-3 px-4">
                  <button onClick={() => toggleActive(u.id)} className="text-xs text-teal-600 hover:underline">
                    {u.isActive ? 'Disable' : 'Enable'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <form onSubmit={handleCreate} className="bg-white dark:bg-stone-900 rounded-2xl max-w-sm w-full p-6 space-y-3.5 border border-stone-200 dark:border-stone-800">
            <h3 className="text-lg font-bold">Add Staff / User</h3>
            <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
            <input required type="email" placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
            <input placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
            <input required type="password" placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm" />
            <select value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm">
              <option value="STAFF">Parking Staff</option>
              <option value="ADMIN">Admin</option>
              <option value="CUSTOMER">Customer</option>
            </select>
            <div className="flex gap-2 pt-2">
              <button type="submit" className="flex-1 py-2.5 rounded-xl bg-teal-600 text-white text-sm font-semibold">Create</button>
              <button type="button" onClick={() => setShowModal(false)} className="flex-1 py-2.5 rounded-xl bg-stone-100 dark:bg-stone-800 text-sm">Cancel</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
