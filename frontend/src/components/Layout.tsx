import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  ParkingSquare,
  Car,
  ArrowRightLeft,
  CalendarClock,
  DollarSign,
  BarChart3,
  Users,
  LogOut,
  Sun,
  Moon,
  Menu,
  X,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export function Layout({ children }: { children: React.ReactNode }) {
  const { user, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navItems =
    user?.role === 'ADMIN'
      ? [
          { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
          { to: '/parking', label: 'Parking Layout', icon: ParkingSquare },
          { to: '/entry-exit', label: 'Entry & Exit', icon: ArrowRightLeft },
          { to: '/vehicles', label: 'Vehicles', icon: Car },
          { to: '/bookings', label: 'Bookings', icon: CalendarClock },
          { to: '/pricing', label: 'Pricing Rules', icon: DollarSign },
          { to: '/reports', label: 'Reports', icon: BarChart3 },
          { to: '/users', label: 'Staff & Users', icon: Users },
        ]
      : user?.role === 'STAFF'
      ? [
          { to: '/staff', label: 'Staff Console', icon: LayoutDashboard },
          { to: '/entry-exit', label: 'Entry & Exit', icon: ArrowRightLeft },
          { to: '/parking', label: 'Parking Layout', icon: ParkingSquare },
          { to: '/vehicles', label: 'Vehicles', icon: Car },
          { to: '/bookings', label: 'Bookings', icon: CalendarClock },
        ]
      : [
          { to: '/customer', label: 'My Dashboard', icon: LayoutDashboard },
          { to: '/parking', label: 'Available Slots', icon: ParkingSquare },
          { to: '/vehicles', label: 'My Vehicles', icon: Car },
          { to: '/bookings', label: 'My Bookings', icon: CalendarClock },
        ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex bg-stone-50 dark:bg-stone-950">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-40 w-64 bg-teal-950 text-white flex flex-col transition-transform duration-200 no-print ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-white/10">
          <Link to="/" className="flex items-center gap-2.5 font-bold text-lg tracking-tight">
            <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center text-stone-950 font-extrabold">
              P
            </div>
            <span>ParkEase</span>
          </Link>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-stone-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  active
                    ? 'bg-amber-500 text-stone-950 shadow-sm'
                    : 'text-stone-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="flex items-center gap-2.5 px-2">
            <div className="w-8 h-8 rounded-full bg-amber-500/20 border border-amber-400/40 flex items-center justify-center text-xs font-bold">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium truncate">{user?.name}</p>
              <p className="text-xs text-amber-300 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> {user?.role}
              </p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-red-500/20 text-stone-200 hover:text-red-200 text-sm font-medium transition-colors"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white dark:bg-stone-900 border-b border-stone-200 dark:border-stone-800 flex items-center justify-between px-4 lg:px-8 no-print">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-stone-100 dark:hover:bg-stone-800"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-medium text-stone-500 dark:text-stone-400 hidden sm:block">
              Local Parking Management System
            </h1>
          </div>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl border border-stone-200 dark:border-stone-700 hover:bg-stone-100 dark:hover:bg-stone-800 transition-colors"
            title="Toggle Light/Dark Mode"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-stone-600" />}
          </button>
        </header>

        <main className="flex-1 p-4 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
