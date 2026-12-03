import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Building2,
  Layers,
  Tag,
  ShoppingCart,
  Users,
  ShieldAlert,
  ArrowLeft,
  LogOut,
  Shield,
  Menu,
  X,
  ExternalLink,
  Activity,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const superAdminNavItems = [
  { name: 'Platform Overview', path: '/superadmin/dashboard', icon: LayoutDashboard },
  { name: 'Gym Tenants', path: '/superadmin/gyms', icon: Building2 },
  { name: 'SaaS Pricing Plans', path: '/superadmin/plans', icon: Layers },
  { name: 'Coupon Codes', path: '/superadmin/coupons', icon: Tag },
  { name: 'Checkout Leads', path: '/superadmin/checkout-leads', icon: ShoppingCart },
  { name: 'Platform Users', path: '/superadmin/users', icon: Users },
  { name: 'Audit & Security Logs', path: '/superadmin/audit-logs', icon: ShieldAlert },
];

export const SuperAdminLayout = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#0B0F19] text-gray-100 flex flex-col lg:flex-row font-sans selection:bg-indigo-500 selection:text-white">
      {/* Mobile Top Header */}
      <div className="lg:hidden sticky top-0 z-30 flex items-center justify-between px-4 py-3.5 bg-[#111827]/95 backdrop-blur-md border-b border-gray-800">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-black shadow-md shadow-indigo-600/30">
            <Shield className="w-4 h-4" />
          </div>
          <div>
            <span className="font-extrabold text-sm text-white tracking-tight">
              Fit<span className="text-indigo-400">Core</span>
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 block -mt-1">
              Super Admin
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="p-2 rounded-xl text-gray-400 hover:text-white hover:bg-gray-800 transition-colors"
          aria-label="Toggle navigation menu"
        >
          {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          onClick={() => setMobileMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-64 bg-[#111827] border-r border-gray-800 flex flex-col justify-between overflow-y-auto transition-transform duration-300 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div>
          {/* Brand & SuperAdmin Label */}
          <div className="p-6 border-b border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 flex items-center justify-center text-white shadow-lg shadow-indigo-500/25">
                <Shield className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-extrabold tracking-tight text-white">
                  Fit<span className="text-indigo-400">Core</span>
                </h2>
                <span className="inline-flex items-center gap-1 text-[10px] font-extrabold tracking-wider uppercase text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded-full border border-amber-400/20">
                  <Activity className="w-2.5 h-2.5" /> Super Admin
                </span>
              </div>
            </div>
            <p className="text-[11px] text-gray-400 mt-3 font-medium">
              Multi-tenant Platform Operations & Control Plane
            </p>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1.5 text-xs font-semibold">
            {superAdminNavItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl transition-all ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30 font-bold'
                        : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  <span>{item.name}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom Actions: Return to Gym & Logout */}
        <div className="p-4 border-t border-gray-800 space-y-2 bg-[#0B0F19]/50">
          <Link
            to="/dashboard"
            className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-gray-800/80 hover:bg-gray-700/80 text-gray-200 hover:text-white font-semibold text-xs border border-gray-700 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Go to Gym Tenant Desk</span>
          </Link>

          <button
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 px-3 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl font-semibold text-xs transition"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header bar for Desktop */}
        <header className="hidden lg:flex items-center justify-between px-8 py-4 bg-[#111827]/80 backdrop-blur-md border-b border-gray-800">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-gray-400">Environment:</span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono font-bold text-[10px]">
              PRODUCTION MASTER
            </span>
          </div>

          <div className="flex items-center gap-4">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-400 hover:text-indigo-300 transition"
            >
              <span>Gym Workspace</span>
              <ExternalLink className="w-3 h-3" />
            </Link>

            <div className="flex items-center gap-3 pl-4 border-l border-gray-800">
              <div className="text-right">
                <span className="block text-xs font-bold text-white leading-none">
                  {user?.name || 'Super Admin'}
                </span>
                <span className="text-[10px] text-gray-400 font-mono">
                  {user?.email || 'admin@fitcore.app'}
                </span>
              </div>
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 flex items-center justify-center text-white font-bold text-xs ring-2 ring-indigo-500/30">
                {user?.name ? user.name[0].toUpperCase() : 'A'}
              </div>
            </div>
          </div>
        </header>

        {/* Sub-view Content Container */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default SuperAdminLayout;
