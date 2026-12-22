import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Car, Lock, Mail, User, Phone, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { api } from '../lib/api';

export function LoginPage() {
  const [mode, setMode] = useState<'login' | 'signup' | 'forgot'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);

  const { login, signup } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const redirectByRole = (role: string) => {
    if (role === 'ADMIN') navigate('/admin');
    else if (role === 'STAFF') navigate('/staff');
    else navigate('/customer');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        const user = await login(email, password);
        showToast(`Welcome back, ${user.name}!`);
        redirectByRole(user.role);
      } else if (mode === 'signup') {
        const user = await signup({ name, email, phone, password });
        showToast('Account created successfully!');
        redirectByRole(user.role);
      } else {
        await api.post('/auth/forgot-password', { email, newPassword: password });
        showToast('Password reset successful! Please sign in.');
        setMode('login');
      }
    } catch (err: any) {
      showToast(err.response?.data?.error || 'Action failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  const quickDemoLogin = async (demoEmail: string, demoPass: string) => {
    setLoading(true);
    try {
      const user = await login(demoEmail, demoPass);
      showToast(`Signed in as ${user.name}`);
      redirectByRole(user.role);
    } catch {
      showToast('Demo login failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-teal-950 via-teal-900 to-amber-950 p-4">
      <div className="w-full max-w-md bg-white dark:bg-stone-900 rounded-2xl shadow-2xl border border-stone-200/20 overflow-hidden">
        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-amber-500 flex items-center justify-center text-stone-950 font-bold shadow-md">
              <Car className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-stone-900 dark:text-white">ParkEase</h1>
              <p className="text-xs text-stone-500 dark:text-stone-400">Local Parking Management System</p>
            </div>
          </div>

          <div className="flex gap-2 p-1 bg-stone-100 dark:bg-stone-800 rounded-xl mb-6 text-sm font-medium">
            <button
              type="button"
              onClick={() => setMode('login')}
              className={`flex-1 py-2 rounded-lg transition-colors ${
                mode === 'login' ? 'bg-white dark:bg-stone-700 shadow-sm text-teal-600 dark:text-white' : 'text-stone-500'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setMode('signup')}
              className={`flex-1 py-2 rounded-lg transition-colors ${
                mode === 'signup' ? 'bg-white dark:bg-stone-700 shadow-sm text-teal-600 dark:text-white' : 'text-stone-500'
              }`}
            >
              Customer Signup
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Vikram Patel"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">Phone Number</label>
                  <div className="relative">
                    <Phone className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="9876543210"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@parkease.local"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-600 dark:text-stone-400 mb-1">
                {mode === 'forgot' ? 'New Password' : 'Password'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-stone-400" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-stone-200 dark:border-stone-700 bg-stone-50 dark:bg-stone-800 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-semibold text-sm shadow-sm transition-colors disabled:opacity-50"
            >
              {loading
                ? 'Please wait...'
                : mode === 'login'
                ? 'Sign In'
                : mode === 'signup'
                ? 'Create Customer Account'
                : 'Reset Password'}
            </button>
          </form>

          <div className="mt-4 text-center">
            {mode !== 'forgot' ? (
              <button
                type="button"
                onClick={() => setMode('forgot')}
                className="text-xs text-teal-600 dark:text-teal-400 hover:underline inline-flex items-center gap-1"
              >
                <KeyRound className="w-3 h-3" /> Forgot Password?
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setMode('login')}
                className="text-xs text-teal-600 dark:text-teal-400 hover:underline"
              >
                Back to Sign In
              </button>
            )}
          </div>

          <div className="mt-6 pt-5 border-t border-stone-200 dark:border-stone-800">
            <p className="text-xs font-medium text-stone-500 dark:text-stone-400 mb-2.5 text-center">
              Quick Demo Access (Local Presentation)
            </p>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => quickDemoLogin('admin@parkease.local', 'Admin@123')}
                className="py-2 px-2 rounded-lg bg-teal-950 text-white text-xs font-medium hover:bg-teal-900"
              >
                Admin
              </button>
              <button
                type="button"
                onClick={() => quickDemoLogin('staff1@parkease.local', 'Staff@123')}
                className="py-2 px-2 rounded-lg bg-teal-600 text-white text-xs font-medium hover:bg-teal-700"
              >
                Staff
              </button>
              <button
                type="button"
                onClick={() => quickDemoLogin('customer1@parkease.local', 'Customer@123')}
              className="py-2 px-2 rounded-lg bg-amber-500 text-stone-950 text-xs font-medium hover:bg-amber-400"
            >
              Customer
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
