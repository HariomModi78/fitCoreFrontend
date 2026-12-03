import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Building2,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  Clock,
  ShieldCheck,
  Edit2,
  Calendar,
  X,
  Plus,
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import Modal from '../../components/ui/Modal';
import Select from '../../components/ui/Select';
import useDebounce from '../../hooks/useDebounce';

export const SuperAdminGymsPage = () => {
  const queryClient = useQueryClient();
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 350);
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Selected Gym for Management Modal
  const [selectedGym, setSelectedGym] = useState(null);
  const [newStatus, setNewStatus] = useState('active');
  const [extendDays, setExtendDays] = useState(0);
  const [successToast, setSuccessToast] = useState('');

  // Fetch gyms with debounced search & filters
  const { data: gymData, isLoading, error } = useQuery({
    queryKey: ['superadmin-gyms', debouncedSearch, statusFilter, page],
    queryFn: async () => {
      const res = await apiClient.get('/superadmin/gyms', {
        params: {
          search: debouncedSearch || undefined,
          status: statusFilter,
          page,
          limit: 20,
        },
      });
      return res.data;
    },
    staleTime: 60 * 1000,
  });

  const gyms = gymData?.gyms || [];
  const pagination = gymData?.pagination || {};

  // Mutation to update gym status & trial extension
  const updateGymMutation = useMutation({
    mutationFn: async ({ id, status, extendDays }) => {
      const res = await apiClient.patch(`/superadmin/gyms/${id}/status`, {
        status,
        extendDays,
      });
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['superadmin-gyms'] });
      queryClient.invalidateQueries({ queryKey: ['superadmin-stats'] });
      setSuccessToast('Gym tenant updated successfully!');
      setSelectedGym(null);
      setTimeout(() => setSuccessToast(''), 3500);
    },
  });

  const handleOpenManageModal = (gym) => {
    setSelectedGym(gym);
    setNewStatus(gym.effectiveSaasStatus || gym.saasStatus || gym.status || 'active');
    setExtendDays(0);
  };

  const handleSaveGymChanges = (e) => {
    e.preventDefault();
    if (!selectedGym) return;
    updateGymMutation.mutate({
      id: selectedGym._id,
      status: newStatus,
      extendDays: parseInt(extendDays, 10) || 0,
    });
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            Gym Tenants Directory
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Browse, inspect, and manage status or extend trials for all gym businesses on FitCore.
          </p>
        </div>
      </div>

      {successToast && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successToast}</span>
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="bg-[#111827] border border-gray-800 rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        {/* Status filter tabs */}
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {[
            { id: 'all', label: 'All Gyms' },
            { id: 'active', label: 'Active' },
            { id: 'trial', label: 'Trial' },
            { id: 'expired', label: 'Expired' },
            { id: 'suspended', label: 'Suspended' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setStatusFilter(tab.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
                  : 'text-gray-400 hover:text-white hover:bg-gray-800'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search gym name, slug, email, phone..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Gym Tenants Table */}
      <div className="bg-[#111827] border border-gray-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-gray-400 uppercase tracking-wider bg-gray-900/60 border-b border-gray-800">
              <tr>
                <th className="py-3.5 px-4">Gym Tenant</th>
                <th className="py-3.5 px-4">Owner Info</th>
                <th className="py-3.5 px-4">WhatsApp Phone</th>
                <th className="py-3.5 px-4">SaaS Plan & Billing</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading tenants...
                  </td>
                </tr>
              ) : gyms.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    No gym tenants matching filter criteria.
                  </td>
                </tr>
              ) : (
                gyms.map((gym) => {
                  const rawEnd =
                    gym.saasExpiresAt ||
                    gym.subscription?.endDate ||
                    gym.subscription?.currentPeriodEnd;
                  const subEnd = rawEnd ? new Date(rawEnd) : null;
                  const isExpired = subEnd && subEnd < new Date();
                  const planName =
                    gym.subscription?.planNameSnapshot ||
                    gym.subscription?.planId?.name ||
                    gym.saasPlanId?.name ||
                    '7-Day Trial';

                  return (
                    <tr key={gym._id} className="hover:bg-gray-800/30 transition">
                      {/* Gym Name & Slug */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white text-sm">{gym.name}</div>
                        <span className="text-[11px] font-mono text-indigo-400">
                          /{gym.slug}
                        </span>
                      </td>

                      {/* Owner Info */}
                      <td className="py-3.5 px-4">
                        <div className="text-white font-semibold">
                          {gym.ownerId?.name || 'Manager'}
                        </div>
                        <div className="text-[11px] text-gray-400 font-mono">
                          {gym.ownerId?.email || gym.email}
                        </div>
                      </td>

                      {/* Phone & WhatsApp status */}
                      <td className="py-3.5 px-4">
                        <div className="font-mono text-gray-300">{gym.phone || 'N/A'}</div>
                        {gym.ownerId?.phoneVerified ? (
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400 font-bold">
                            <ShieldCheck className="w-3 h-3" /> WhatsApp Verified
                          </span>
                        ) : (
                          <span className="text-[10px] text-gray-500">Unverified</span>
                        )}
                      </td>

                      {/* SaaS Plan & Expiry */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white flex items-center gap-1.5 flex-wrap">
                          <span>{planName}</span>
                          {typeof gym.subscription?.amount === 'number' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                              ₹{Number(gym.subscription.amount).toLocaleString('en-IN')}
                            </span>
                          )}
                          {gym.subscription?.couponCode && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-mono">
                              {gym.subscription.couponCode}
                            </span>
                          )}
                        </div>
                        {subEnd && (
                          <span
                            className={`text-[11px] font-mono ${
                              isExpired ? 'text-red-400' : 'text-gray-400'
                            }`}
                          >
                            Ends: {subEnd.toLocaleDateString('en-IN')}
                          </span>
                        )}
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        {(() => {
                          const st = gym.effectiveSaasStatus || gym.saasStatus || gym.status;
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

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => handleOpenManageModal(gym)}
                          className="px-3 py-1.5 bg-gray-800 hover:bg-indigo-600 hover:text-white rounded-xl text-[11px] font-bold text-gray-300 transition inline-flex items-center gap-1"
                        >
                          <Edit2 className="w-3 h-3" />
                          <span>Manage</span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Card Rows */}
        <div className="md:hidden divide-y divide-gray-800/80">
          {isLoading ? (
            <div className="py-12 text-center text-xs text-gray-500">
              <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
              Loading tenants...
            </div>
          ) : gyms.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-500">
              No gym tenants matching filter criteria.
            </div>
          ) : (
            gyms.map((gym) => {
              const rawEnd =
                gym.saasExpiresAt ||
                gym.subscription?.endDate ||
                gym.subscription?.currentPeriodEnd;
              const subEnd = rawEnd ? new Date(rawEnd) : null;
              const isExpired = subEnd && subEnd < new Date();
              const planName =
                gym.subscription?.planNameSnapshot ||
                gym.subscription?.planId?.name ||
                gym.saasPlanId?.name ||
                '7-Day Trial';
              const st = gym.effectiveSaasStatus || gym.saasStatus || gym.status;

              return (
                <div key={gym._id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-white text-sm truncate">{gym.name}</p>
                      <p className="text-[11px] font-mono text-indigo-400 truncate">/{gym.slug}</p>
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
                      <span className="font-semibold text-white truncate block">
                        {gym.ownerId?.name || 'Manager'}
                      </span>
                      <span className="text-[10px] text-gray-400 font-mono truncate block">
                        {gym.ownerId?.email || gym.email}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-500 block font-semibold">Plan & Billing</span>
                      <span className="font-semibold text-white truncate block">{planName}</span>
                      {subEnd && (
                        <span className={`text-[10px] font-mono block ${isExpired ? 'text-red-400' : 'text-gray-400'}`}>
                          Ends: {subEnd.toLocaleDateString('en-IN')}
                        </span>
                      )}
                    </div>
                    <div className="col-span-2 flex items-center justify-between gap-2 pt-2 border-t border-gray-800/80">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span className="font-mono text-gray-300 text-[11px] truncate">
                          {gym.phone || 'N/A'}
                        </span>
                        {gym.ownerId?.phoneVerified && (
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <button
                        onClick={() => handleOpenManageModal(gym)}
                        className="px-3 py-1.5 bg-gray-800 hover:bg-indigo-600 hover:text-white rounded-xl text-[11px] font-bold text-gray-300 transition inline-flex items-center gap-1 shrink-0"
                      >
                        <Edit2 className="w-3 h-3" />
                        <span>Manage</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Pagination controls */}
        {pagination.totalPages > 1 && (
          <div className="p-4 border-t border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-400">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} gyms)
            </span>
            <div className="flex gap-2">
              <button
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex-1 sm:flex-initial px-3 py-1.5 sm:py-1 bg-gray-800 rounded-lg text-white disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="flex-1 sm:flex-initial px-3 py-1.5 sm:py-1 bg-gray-800 rounded-lg text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Manage Gym Modal */}
      <Modal
        isOpen={!!selectedGym}
        onClose={() => setSelectedGym(null)}
        maxWidth="max-w-md"
        className="!bg-[#111827] !border-gray-800 text-white"
      >
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-gray-800 shrink-0">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-indigo-500/20 flex items-center justify-center text-indigo-400">
                <Building2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Manage Tenant</h3>
                <p className="text-[10px] text-gray-400 font-mono">/{selectedGym?.slug}</p>
              </div>
            </div>
            <button
              onClick={() => setSelectedGym(null)}
              className="text-gray-400 hover:text-white p-1 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <form onSubmit={handleSaveGymChanges} className="flex flex-col flex-1 min-h-0 overflow-hidden">
            <div className="p-5 space-y-4 overflow-y-auto flex-1 min-h-0 text-xs overscroll-contain">
              <div>
                <Select
                  label="Tenant Status"
                  variant="dark"
                  value={newStatus}
                  options={[
                    { value: 'active', label: 'Active (Full platform access)', badge: 'Active' },
                    { value: 'trial', label: 'Trial (7-day trial evaluation)', badge: 'Trial' },
                    { value: 'suspended', label: 'Suspended (Workspace access blocked)', badge: 'Suspended' },
                  ]}
                  onChange={(e) => setNewStatus(e.target.value)}
                />
              </div>

              <div>
                <label className="block text-gray-400 font-semibold mb-1">
                  Grant / Extend Complimentary Days
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                  {[7, 15, 30, 90].map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setExtendDays(d)}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-bold transition ${
                        extendDays === d
                          ? 'bg-indigo-600 border-indigo-500 text-white'
                          : 'bg-gray-900 border-gray-800 text-gray-300 hover:bg-gray-800'
                      }`}
                    >
                      +{d} Days
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="Custom extra days"
                  value={extendDays || ''}
                  onChange={(e) => setExtendDays(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 bg-gray-900 border border-gray-800 rounded-xl text-white focus:outline-none focus:border-indigo-500"
                />
                <p className="text-[10px] text-gray-500 mt-1">
                  Extends the gym's SaaS subscription expiry date without requiring payment.
                </p>
              </div>
            </div>

            <div className="p-4 bg-gray-900/60 border-t border-gray-800 flex gap-3 shrink-0">
              <Button
                type="button"
                variant="secondary"
                size="md"
                className="flex-1 bg-gray-800 text-gray-300 hover:text-white border-none"
                onClick={() => setSelectedGym(null)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="md"
                isLoading={updateGymMutation.isPending}
                className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white border-none"
              >
                Save Updates
              </Button>
            </div>
          </form>
        </div>
      </Modal>
    </div>
  );
};

export default SuperAdminGymsPage;
