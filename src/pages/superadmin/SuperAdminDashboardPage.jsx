import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  Building2,
  Users,
  CreditCard,
  Layers,
  ArrowUpRight,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  Clock,
  Sparkles,
  ExternalLink,
} from 'lucide-react';
import apiClient from '../../api/apiClient';

export const SuperAdminDashboardPage = () => {
  const { data: statsData, isLoading, error } = useQuery({
    queryKey: ['superadmin-stats'],
    queryFn: async () => {
      const res = await apiClient.get('/superadmin/stats');
      return res.data;
    },
  });

  const summary = statsData?.summary || {};
  const recentGyms = statsData?.recentGyms || [];

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 text-gray-400">
        <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs font-semibold">Loading platform telemetry...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400 text-xs">
        Failed to load platform stats: {error.message}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Title & Status Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 text-[10px] font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3 h-3 text-indigo-400" /> Platform Command Center
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Platform Overview
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Real-time telemetry and management across all registered gym tenants and subscriptions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            to="/superadmin/gyms"
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 shadow-lg shadow-indigo-600/20"
          >
            <Building2 className="w-4 h-4" />
            <span>Manage All Gyms</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Gyms */}
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-5 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400">Total Gym Tenants</span>
            <div className="w-8 h-8 rounded-lg bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <Building2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-3xl font-black text-white">{summary.totalGyms || 0}</span>
            <div className="flex items-center gap-2 mt-1 text-[11px] text-gray-400">
              <span className="text-emerald-400 font-bold">{summary.activeGyms || 0} active</span>
              <span>•</span>
              <span className="text-amber-400 font-bold">{summary.trialGyms || 0} on trial</span>
            </div>
          </div>
        </div>

        {/* Estimated MRR */}
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-5 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400">Estimated MRR (SaaS)</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-3xl font-black text-white">
              ₹{(summary.estimatedMRR || 0).toLocaleString('en-IN')}
            </span>
            <p className="text-[11px] text-gray-400 mt-1">Monthly Recurring Revenue</p>
          </div>
        </div>

        {/* Registered Gym Owners & Active Paid Licenses */}
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-5 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400">Gym Owners & Licenses</span>
            <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-400 flex items-center justify-center">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-3xl font-black text-white">
              {(summary.totalOwners || 0).toLocaleString('en-IN')}
            </span>
            <div className="flex items-center gap-1.5 mt-1 text-[11px] text-emerald-400 font-semibold">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{summary.activePaidSubscriptions || 0} active paid SaaS licenses</span>
            </div>
          </div>
        </div>

        {/* Suspended / Needs Attention */}
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-5 space-y-3 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gray-400">Suspended / Inactive</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <div>
            <span className="text-3xl font-black text-white">{summary.suspendedGyms || 0}</span>
            <p className="text-[11px] text-gray-400 mt-1">Requires subscription renewal</p>
          </div>
        </div>
      </div>

      {/* Recent Gym Tenants Section */}
      <div className="bg-[#111827] border border-gray-800 rounded-3xl p-6 space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-white">Recently Registered Gym Tenants</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Latest business registrations across the FitCore SaaS network.
            </p>
          </div>
          <Link
            to="/superadmin/gyms"
            className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-gray-400 uppercase tracking-wider border-b border-gray-800">
              <tr>
                <th className="py-3 px-3">Gym Name</th>
                <th className="py-3 px-3">Owner Contact</th>
                <th className="py-3 px-3">SaaS Plan & Expiry</th>
                <th className="py-3 px-3">Tenant Status</th>
                <th className="py-3 px-3 text-right">Registered</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 font-medium text-gray-300">
              {recentGyms.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-gray-500">
                    No gym tenants found.
                  </td>
                </tr>
              ) : (
                recentGyms.map((g) => (
                  <tr key={g._id} className="hover:bg-gray-800/30 transition">
                    <td className="py-3 px-3 font-bold text-white">
                      <div>{g.name}</div>
                      <span className="text-[10px] font-mono text-gray-500">/{g.slug}</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <span>{g.ownerId?.name || 'Owner'}</span>
                        {g.ownerId?.phoneVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" title="WhatsApp Verified" />
                        )}
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono">
                        {g.ownerId?.email || g.email}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-semibold text-white">
                        {g.saasPlanId?.name || (g.saasStatus === 'trial' ? '7-Day Trial' : 'No Active Plan')}
                      </div>
                      <div className="text-[11px] text-gray-400 font-mono">
                        {g.saasExpiresAt
                          ? `Expires: ${new Date(g.saasExpiresAt).toLocaleDateString('en-IN')}`
                          : 'Trial'}
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      {(() => {
                        const st = g.effectiveSaasStatus || g.saasStatus || g.status;
                        return (
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                              st === 'active'
                                ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                : st === 'trial'
                                ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                                : 'bg-red-500/10 text-red-400 border border-red-500/20'
                            }`}
                          >
                            {st}
                          </span>
                        );
                      })()}
                    </td>
                    <td className="py-3 px-3 text-right text-gray-500 font-mono text-[11px]">
                      {g.createdAt ? new Date(g.createdAt).toLocaleDateString() : 'N/A'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Rows */}
        <div className="md:hidden divide-y divide-gray-800/80">
          {recentGyms.length === 0 ? (
            <div className="py-8 text-center text-xs text-gray-500">
              No gym tenants found.
            </div>
          ) : (
            recentGyms.map((g) => {
              const st = g.effectiveSaasStatus || g.saasStatus || g.status;
              return (
                <div key={g._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-white text-sm truncate">{g.name}</p>
                      <p className="text-[11px] font-mono text-gray-500 truncate">/{g.slug}</p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider shrink-0 ${
                        st === 'active'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                          : st === 'trial'
                          ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                          : 'bg-red-500/10 text-red-400 border border-red-500/20'
                      }`}
                    >
                      {st}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3 bg-gray-900/60 rounded-xl text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-500 block font-semibold">Owner</span>
                      <span className="font-semibold text-white flex items-center gap-1 truncate">
                        <span className="truncate">{g.ownerId?.name || 'Owner'}</span>
                        {g.ownerId?.phoneVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-500 block font-semibold">SaaS Plan</span>
                      <span className="font-semibold text-white truncate block">
                        {g.saasPlanId?.name || (g.saasStatus === 'trial' ? '7-Day Trial' : 'No Active Plan')}
                      </span>
                    </div>
                    <div className="col-span-2 flex items-center justify-between gap-2 pt-2 border-t border-gray-800/80 text-[11px] text-gray-400 font-mono">
                      <span className="truncate">{g.ownerId?.email || g.email}</span>
                      <span className="shrink-0">
                        {g.saasExpiresAt
                          ? `Exp: ${new Date(g.saasExpiresAt).toLocaleDateString('en-IN')}`
                          : 'Trial'}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDashboardPage;
