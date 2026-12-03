import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Search,
  CheckCircle2,
  XCircle,
  MessageCircle,
  Eye,
  CheckCheck,
  X,
  AlertTriangle,
  Trash2,
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import useDebounce from '../../hooks/useDebounce';

const STATUS_BADGES = {
  purchased: {
    label: 'Purchased',
    cls: 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30',
  },
  payment_initiated: {
    label: 'Clicked Pay (Unfinished)',
    cls: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  payment_abandoned: {
    label: 'Payment Left / Cancelled',
    cls: 'bg-orange-500/15 text-orange-400 border-orange-500/30',
  },
  payment_failed: {
    label: 'Payment Failed',
    cls: 'bg-red-500/15 text-red-400 border-red-500/30',
  },
  checkout_opened: {
    label: 'Left Checkout',
    cls: 'bg-gray-700/40 text-gray-300 border-gray-600/40',
  },
};

export const SuperAdminCheckoutLeadsPage = () => {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const debouncedSearch = useDebounce(searchTerm, 350);
  const [page, setPage] = useState(1);

  const [selectedUserLead, setSelectedUserLead] = useState(null);
  const [confirmResolveUser, setConfirmResolveUser] = useState(null);
  const [successMsg, setSuccessMsg] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['superadmin-checkout-leads', statusFilter, debouncedSearch, page],
    queryFn: async () => {
      const res = await apiClient.get('/superadmin/checkout-leads', {
        params: {
          status: statusFilter,
          search: debouncedSearch || undefined,
          page,
          limit: 25,
        },
      });
      return res.data;
    },
    staleTime: 30 * 1000,
  });

  const resolveMutation = useMutation({
    mutationFn: async (userId) => {
      const res = await apiClient.delete(`/superadmin/checkout-leads/user/${userId}`);
      return res.data;
    },
    onSuccess: (resData) => {
      queryClient.invalidateQueries({ queryKey: ['superadmin-checkout-leads'] });
      setConfirmResolveUser(null);
      setSelectedUserLead(null);
      setSuccessMsg(
        `Resolved! Deleted ${resData?.deletedCount || 0} checkout attempt document(s).`
      );
      setTimeout(() => setSuccessMsg(''), 3500);
    },
  });

  const users = data?.users || [];
  const summary = data?.summary || {};
  const pagination = data?.pagination || {};

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          SaaS Checkout Leads & Attempts
        </h1>
        <p className="text-xs sm:text-sm text-gray-400 mt-1">
          Grouped by gym owner. Click any user to inspect all their checkout attempts & coupons tried, or mark as resolved.
        </p>
      </div>

      {successMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Summary KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-4">
          <p className="text-xs text-gray-400 font-semibold">Users With Attempts</p>
          <p className="text-2xl font-black text-white mt-1">{summary.total || 0}</p>
        </div>
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-4">
          <p className="text-xs text-emerald-400 font-semibold">Purchased</p>
          <p className="text-2xl font-black text-white mt-1">{summary.purchased || 0}</p>
        </div>
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-4">
          <p className="text-xs text-orange-400 font-semibold">Clicked Pay & Dropped</p>
          <p className="text-2xl font-black text-white mt-1">{summary.paymentAbandoned || 0}</p>
        </div>
        <div className="bg-[#111827] border border-gray-800 rounded-2xl p-4">
          <p className="text-xs text-gray-400 font-semibold">Left at Checkout</p>
          <p className="text-2xl font-black text-white mt-1">{summary.checkoutLeft || 0}</p>
        </div>
      </div>

      {/* Filter Tabs & Search */}
      <div className="bg-[#111827] border border-gray-800 rounded-2xl p-3.5 sm:p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-1.5 w-full md:w-auto">
          {[
            { id: 'all', label: 'All Users' },
            { id: 'purchased', label: 'Purchased' },
            { id: 'abandoned', label: 'Payment Dropped / Failed' },
            { id: 'checkout_opened', label: 'Left Checkout' },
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

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search gym, owner, phone, coupon..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setPage(1);
            }}
            className="w-full pl-10 pr-4 py-2 bg-gray-900 border border-gray-800 rounded-xl text-xs text-white placeholder-gray-500 focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Grouped Users Table */}
      <div className="bg-[#111827] border border-gray-800 rounded-3xl overflow-hidden shadow-xl">
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] text-gray-400 uppercase tracking-wider bg-gray-900/60 border-b border-gray-800">
              <tr>
                <th className="py-3.5 px-4">Gym & Owner</th>
                <th className="py-3.5 px-4">Support Contact</th>
                <th className="py-3.5 px-4">Attempts</th>
                <th className="py-3.5 px-4">Latest Plan</th>
                <th className="py-3.5 px-4">Latest Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60 text-gray-300 font-medium">
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Loading checkout leads...
                  </td>
                </tr>
              ) : users.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-gray-500">
                    No unresolved checkout attempts found.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const badge = STATUS_BADGES[u.latestStatus] || STATUS_BADGES.checkout_opened;
                  const cleanPhone = (u.phone || '').replace(/\D/g, '');
                  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

                  return (
                    <tr
                      key={u.userId}
                      onClick={() => setSelectedUserLead(u)}
                      className="hover:bg-gray-800/40 transition cursor-pointer"
                    >
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-white">{u.gymName || 'Gym'}</div>
                        <div className="text-[11px] text-gray-400">{u.ownerName || 'Owner'}</div>
                      </td>

                      <td className="py-3.5 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-gray-300">{u.phone || 'N/A'}</span>
                          {waPhone && (
                            <a
                              href={`https://wa.me/${waPhone}`}
                              target="_blank"
                              rel="noreferrer"
                              className="p-1 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 transition"
                              title="Message on WhatsApp"
                            >
                              <MessageCircle className="w-3.5 h-3.5" />
                            </a>
                          )}
                        </div>
                        {u.email && (
                          <div className="text-[11px] text-gray-400 font-mono">{u.email}</div>
                        )}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono font-bold">
                          {u.totalAttempts} {u.totalAttempts === 1 ? 'attempt' : 'attempts'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{u.latestPlanName}</div>
                        <div className="text-[11px] font-mono text-gray-400">
                          ₹{Number(u.latestFinalAmount ?? 0).toLocaleString('en-IN')}
                          {u.latestAppliedCoupon && (
                            <span className="ml-1.5 text-emerald-400">
                              ({u.latestAppliedCoupon})
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                        <div className="text-[10px] text-gray-500 font-mono mt-1">
                          {u.latestUpdatedAt
                            ? new Date(u.latestUpdatedAt).toLocaleString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : ''}
                        </div>
                      </td>

                      <td
                        className="py-3.5 px-4 text-right whitespace-nowrap"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setSelectedUserLead(u)}
                            className="px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-[11px] font-semibold inline-flex items-center gap-1 transition"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Details</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResolveUser(u)}
                            className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold inline-flex items-center gap-1 transition"
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                            <span>Resolve</span>
                          </button>
                        </div>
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
              Loading checkout leads...
            </div>
          ) : users.length === 0 ? (
            <div className="py-12 text-center text-xs text-gray-500">
              No unresolved checkout attempts found.
            </div>
          ) : (
            users.map((u) => {
              const badge = STATUS_BADGES[u.latestStatus] || STATUS_BADGES.checkout_opened;
              const cleanPhone = (u.phone || '').replace(/\D/g, '');
              const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;

              return (
                <div
                  key={u.userId}
                  onClick={() => setSelectedUserLead(u)}
                  className="p-4 space-y-3 active:bg-gray-800/30 transition cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-white text-sm truncate">{u.gymName || 'Gym'}</p>
                      <p className="text-[11px] text-gray-400 truncate">{u.ownerName || 'Owner'}</p>
                    </div>
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${badge.cls}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 p-3 bg-gray-900/60 rounded-xl text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-500 block font-semibold">Latest Plan</span>
                      <span className="font-semibold text-white truncate block">{u.latestPlanName}</span>
                      <span className="text-[11px] font-mono text-gray-400">
                        ₹{Number(u.latestFinalAmount ?? 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-500 block font-semibold">Attempts</span>
                      <span className="inline-block mt-0.5 px-2 py-0.5 rounded-lg bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 font-mono font-bold text-[11px]">
                        {u.totalAttempts} {u.totalAttempts === 1 ? 'attempt' : 'attempts'}
                      </span>
                    </div>
                    <div
                      className="col-span-2 flex items-center justify-between gap-2 pt-2 border-t border-gray-800/80"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-mono text-gray-300 text-[11px] truncate">
                          {u.phone || 'N/A'}
                        </span>
                        {waPhone && (
                          <a
                            href={`https://wa.me/${waPhone}`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-1 rounded-lg bg-emerald-500/15 text-emerald-400 hover:bg-emerald-500/25 transition shrink-0"
                            title="Message on WhatsApp"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => setSelectedUserLead(u)}
                          className="px-2.5 py-1.5 rounded-lg bg-gray-800 hover:bg-gray-700 text-gray-200 text-[11px] font-semibold inline-flex items-center gap-1"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Details</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResolveUser(u)}
                          className="px-2.5 py-1.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-[11px] font-bold inline-flex items-center gap-1"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>Resolve</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-4 sm:px-5 py-3 border-t border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-gray-400">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} users)
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="flex-1 sm:flex-initial px-3 py-1.5 sm:py-1 rounded-lg bg-gray-800 text-white disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="flex-1 sm:flex-initial px-3 py-1.5 sm:py-1 rounded-lg bg-gray-800 text-white disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Attempts Details Modal */}
      {selectedUserLead && (
        <div
          onClick={() => setSelectedUserLead(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#111827] border border-gray-800 rounded-3xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden shadow-2xl"
          >
            <div className="p-4 sm:p-5 border-b border-gray-800 flex items-start sm:items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-extrabold text-white break-words">
                  {selectedUserLead.gymName} — {selectedUserLead.ownerName}
                </h3>
                <p className="text-[11px] sm:text-xs text-gray-400 font-mono mt-0.5 break-all">
                  {selectedUserLead.phone} • {selectedUserLead.email} •{' '}
                  {selectedUserLead.totalAttempts} total attempt(s)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedUserLead(null)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800 shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-3 flex-1">
              {selectedUserLead.attempts?.map((att, idx) => {
                const badge = STATUS_BADGES[att.status] || STATUS_BADGES.checkout_opened;
                return (
                  <div
                    key={att._id || idx}
                    className="p-4 rounded-2xl bg-gray-900/70 border border-gray-800 space-y-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="font-bold text-white">
                        #{selectedUserLead.attempts.length - idx} • {att.planName}{' '}
                        <span className="font-mono text-gray-400 font-normal">
                          (Payable: ₹{Number(att.finalAmount ?? att.planPrice ?? 0).toLocaleString('en-IN')})
                        </span>
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${badge.cls}`}
                      >
                        {badge.label}
                      </span>
                    </div>

                    {att.failureReason && (
                      <p className="text-[11px] text-red-400">Reason: {att.failureReason}</p>
                    )}

                    <div className="flex items-center justify-between gap-2 flex-wrap pt-1">
                      <div className="flex flex-wrap gap-1.5 items-center">
                        <span className="text-[11px] text-gray-500">Coupons tried:</span>
                        {Array.isArray(att.couponsTried) && att.couponsTried.length > 0 ? (
                          att.couponsTried.map((c, cIdx) => (
                            <span
                              key={cIdx}
                              title={c.message || (c.valid ? 'Valid' : 'Invalid')}
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold border ${
                                c.valid
                                  ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                                  : 'bg-red-500/15 text-red-400 border-red-500/30'
                              }`}
                            >
                              {c.valid ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <XCircle className="w-3 h-3" />
                              )}
                              {c.code}
                            </span>
                          ))
                        ) : (
                          <span className="text-[11px] text-gray-500">None</span>
                        )}
                      </div>

                      <span className="text-[11px] text-gray-500 font-mono">
                        {att.updatedAt
                          ? new Date(att.updatedAt).toLocaleString('en-IN')
                          : ''}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="p-4 border-t border-gray-800 bg-gray-900/40 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => setSelectedUserLead(null)}
                className="w-full sm:w-auto px-4 py-2 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 text-xs font-semibold text-center"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => setConfirmResolveUser(selectedUserLead)}
                className="w-full sm:w-auto justify-center px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <CheckCheck className="w-4 h-4" />
                <span>Mark as Resolved</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal for Marking as Resolved & Deleting User Attempts */}
      {confirmResolveUser && (
        <div
          onClick={() => setConfirmResolveUser(null)}
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-[#111827] border border-gray-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-extrabold text-white">Mark as Resolved?</h3>
                <p className="text-xs text-gray-400">
                  This will permanently delete all checkout attempt documents for this user.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-gray-900 border border-gray-800 text-xs space-y-1">
              <div className="font-bold text-white">
                {confirmResolveUser.gymName} ({confirmResolveUser.ownerName})
              </div>
              <div className="text-gray-400">
                Attempts to be deleted:{' '}
                <span className="text-red-400 font-bold">
                  {confirmResolveUser.totalAttempts} document(s)
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmResolveUser(null)}
                className="px-4 py-2 rounded-xl border border-gray-700 text-gray-300 hover:bg-gray-800 text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={resolveMutation.isPending}
                onClick={() => resolveMutation.mutate(confirmResolveUser.userId)}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {resolveMutation.isPending ? 'Deleting...' : 'Confirm & Delete Attempts'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SuperAdminCheckoutLeadsPage;
