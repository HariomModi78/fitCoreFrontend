import React, { useState, useEffect, useRef } from 'react';
import {
  X,
  CreditCard,
  IndianRupee,
  Calendar,
  FileText,
  Search,
  Phone,
  ChevronRight,
} from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import apiClient from '../../api/apiClient';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import useDebounce from '../../hooks/useDebounce';

export const RecordPaymentModal = ({
  isOpen,
  onClose,
  members = [],
  initialMemberId = '',
  initialAmount = '',
}) => {
  const queryClient = useQueryClient();

  const [selectedMember, setSelectedMember] = useState(null);
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(memberSearchQuery, 300);
  const [memberFilterStatus, setMemberFilterStatus] = useState('all'); // 'all' | 'active' | 'expired'

  const [formData, setFormData] = useState({
    memberId: initialMemberId || '',
    amount: initialAmount ? String(initialAmount) : '',
    paymentMethod: 'upi',
    transactionReference: '',
    paymentDate: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  // Dynamic member search query (scalable for 2,000+ members, debounced)
  const { data: memberSearchResults, isLoading: isSearchingMembers } = useQuery({
    queryKey: ['members-search-for-payment', debouncedSearchQuery, memberFilterStatus],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (debouncedSearchQuery.trim()) {
        params.append('search', debouncedSearchQuery.trim());
      }
      if (memberFilterStatus !== 'all') {
        params.append('status', memberFilterStatus);
      }
      params.append('limit', '25');
      const res = await apiClient.get(`/members?${params.toString()}`);
      return res.data?.members || [];
    },
    enabled: isOpen && !selectedMember,
    staleTime: 1000 * 30,
  });

  const memberList =
    memberSearchResults ||
    (members && members.length > 0 && !memberSearchQuery && memberFilterStatus === 'all'
      ? members
      : []);

  useEffect(() => {
    if (isOpen) {
      if (initialMemberId) {
        const found = members.find((m) => m._id === initialMemberId);
        if (found) {
          setSelectedMember(found);
        } else {
          apiClient
            .get(`/members/${initialMemberId}`)
            .then((res) => {
              if (res.data?.member) {
                setSelectedMember(res.data.member);
              }
            })
            .catch(() => {});
        }
      } else {
        setSelectedMember(null);
      }

      setFormData({
        memberId: initialMemberId || '',
        amount: initialAmount ? String(initialAmount) : '',
        paymentMethod: 'upi',
        transactionReference: '',
        paymentDate: new Date().toISOString().split('T')[0],
        notes: '',
      });
      setMemberSearchQuery('');
      setMemberFilterStatus('all');
      setFieldErrors({});
      setError('');
    }
  }, [isOpen, initialMemberId, initialAmount, members]);

  const handleSelectMember = (member) => {
    setSelectedMember(member);
    setFormData((prev) => ({
      ...prev,
      memberId: member._id,
    }));
    if (fieldErrors.memberId) setFieldErrors((prev) => ({ ...prev, memberId: '' }));
  };

  const handleClearMember = () => {
    setSelectedMember(null);
    setFormData((prev) => ({
      ...prev,
      memberId: '',
    }));
  };

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || submitLockRef.current) return;
    setError('');

    const newErrors = {};
    if (!formData.memberId) {
      newErrors.memberId = 'Please select a member';
    }
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Please enter payment amount';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    try {
      submitLockRef.current = true;
      setIsSubmitting(true);
      const res = await apiClient.post('/payments', {
        memberId: formData.memberId,
        amount: parseFloat(formData.amount),
        paymentMethod: formData.paymentMethod,
        transactionReference: formData.transactionReference,
        paymentDate: formData.paymentDate,
        notes: formData.notes,
      });

      const newPayment = res?.data;
      const paidAmount = parseFloat(formData.amount);

      // Directly update payments cache in memory for instant UI feedback
      if (newPayment) {
        queryClient.setQueriesData({ queryKey: ['payments'] }, (oldData) => {
          if (!oldData) return oldData;
          const prevPayments = Array.isArray(oldData.payments) ? oldData.payments : [];
          const limit = oldData.pagination?.limit || 20;

          // Update pending dues & advance credits in memory (keep non-zero balances)
          let foundInDues = false;
          const updatedPendingDues = (oldData.pendingDues || [])
            .map((due) => {
              const dueMemberId = due.member?._id || due.member;
              if (String(dueMemberId) === String(formData.memberId)) {
                foundInDues = true;
                const remainingDue = (Number(due.dueAmount) || 0) - paidAmount;
                return {
                  ...due,
                  dueAmount: remainingDue,
                  amountPaid: (Number(due.amountPaid) || 0) + paidAmount,
                };
              }
              return due;
            })
            .filter((due) => Number(due.dueAmount) !== 0);

          if (!foundInDues && selectedMember) {
            const currentDue = Number(selectedMember.dueAmount || 0);
            const nextDue = currentDue - paidAmount;
            if (nextDue !== 0) {
              updatedPendingDues.unshift({
                _id: newPayment.subscriptionId || selectedMember.currentSubscriptionId?._id || formData.memberId,
                member: selectedMember,
                planName: selectedMember.currentSubscriptionId?.planNameSnapshot || 'Membership',
                dueAmount: nextDue,
                amountPaid: (Number(selectedMember.currentSubscriptionId?.amountPaid) || 0) + paidAmount,
              });
            }
          }

          const pendingOnly = updatedPendingDues.filter((d) => Number(d.dueAmount) > 0);
          const advancesOnly = updatedPendingDues.filter((d) => Number(d.dueAmount) < 0);

          return {
            ...oldData,
            payments: [newPayment, ...prevPayments].slice(0, limit),
            pendingDues: updatedPendingDues,
            overview: {
              ...oldData.overview,
              paymentsTodayAmount: (Number(oldData.overview?.paymentsTodayAmount) || 0) + paidAmount,
              paymentsTodayCount: (Number(oldData.overview?.paymentsTodayCount) || 0) + 1,
              totalCollectedThisMonth: (Number(oldData.overview?.totalCollectedThisMonth) || 0) + paidAmount,
              pendingDuesTotal: pendingOnly.reduce((sum, d) => sum + Number(d.dueAmount || 0), 0),
              pendingMembersCount: pendingOnly.length,
              totalAdvanceCredits: advancesOnly.reduce((sum, d) => sum + Math.abs(Number(d.dueAmount || 0)), 0),
              advanceMembersCount: advancesOnly.length,
            },
            pagination: {
              ...oldData.pagination,
              total: (Number(oldData.pagination?.total) || 0) + 1,
            },
          };
        });
      }

      // Directly update the member's due amount across active member queries without refetching all members
      queryClient.setQueriesData({ queryKey: ['members'] }, (oldData) => {
        if (!oldData) return oldData;
        const updateMem = (m) => {
          if (m._id !== formData.memberId) return m;
          const currentDue = typeof m.dueAmount === 'number' ? m.dueAmount : 0;
          const newDue = currentDue - paidAmount;
          return {
            ...m,
            dueAmount: newDue,
            currentSubscriptionId: m.currentSubscriptionId
              ? {
                  ...m.currentSubscriptionId,
                  amountPaid: (m.currentSubscriptionId.amountPaid || 0) + paidAmount,
                  dueAmount: newDue,
                  paymentStatus: newDue <= 0 ? (newDue < 0 ? 'overpaid' : 'paid') : 'partially_paid',
                }
              : m.currentSubscriptionId,
          };
        };

        if (Array.isArray(oldData)) return oldData.map(updateMem);
        if (oldData.members && Array.isArray(oldData.members)) {
          return {
            ...oldData,
            members: oldData.members.map(updateMem),
          };
        }
        return oldData;
      });

      // Update dashboard revenue directly in memory without firing a network call
      queryClient.setQueriesData({ queryKey: ['dashboardSummary'] }, (oldData) => {
        if (!oldData) return oldData;
        return {
          ...oldData,
          metrics: {
            ...oldData.metrics,
            revenueThisPeriod: (oldData.metrics?.revenueThisPeriod || 0) + paidAmount,
          },
        };
      });

      queryClient.invalidateQueries({ queryKey: ['payments'] });
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['members-search-for-payment'] });
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });

      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record payment');
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-lg">
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#171717]">Record Payment</h3>
            <p className="text-xs text-gray-500">Collect member payment & generate gym receipt</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Form Body */}
      <form noValidate onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs flex-1 min-h-0 overscroll-contain max-h-[calc(100dvh-130px)] sm:max-h-[calc(88dvh-130px)]">
          {error && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* Member Selection - Searchable Combobox for 2,000+ members (Same as RenewMembershipModal) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-gray-700 font-semibold">
                Select Member *
              </label>
              {selectedMember && (
                <button
                  type="button"
                  onClick={handleClearMember}
                  className="text-[11px] text-[#FF7A00] hover:underline font-semibold"
                >
                  Change Member
                </button>
              )}
            </div>

            {selectedMember ? (
              // Selected Member Highlight Card
              <div className="p-3 bg-gradient-to-r from-orange-50/70 to-amber-50/40 rounded-2xl border border-orange-200/80 flex items-start justify-between gap-3 shadow-xs">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#FF7A00] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    {selectedMember.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-900 text-sm truncate">
                        {selectedMember.name}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-white border border-gray-200 text-[10px] font-mono font-bold text-gray-600">
                        {selectedMember.memberCode}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                          selectedMember.status === 'active'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {selectedMember.status}
                      </span>
                    </div>

                    <div className="text-[11px] text-gray-500 flex items-center gap-2 flex-wrap">
                      <span className="flex items-center gap-1 font-mono">
                        <Phone className="w-3 h-3 text-gray-400" />
                        {selectedMember.phone}
                      </span>
                      {selectedMember.currentSubscriptionId?.planNameSnapshot && (
                        <span>
                          • Plan: <strong className="text-gray-700">{selectedMember.currentSubscriptionId.planNameSnapshot}</strong>
                        </span>
                      )}
                      {selectedMember.currentSubscriptionId?.endDate && (
                        <span>
                          • Expiry: {new Date(selectedMember.currentSubscriptionId.endDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleClearMember}
                  className="p-1.5 text-gray-400 hover:text-gray-700 rounded-lg hover:bg-white/80 transition shrink-0"
                  title="Choose another member"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              // Search Input & Dropdown for finding member
              <div className="space-y-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={memberSearchQuery}
                    onChange={(e) => setMemberSearchQuery(e.target.value)}
                    placeholder="Search 2,000+ members by Name, Mobile, or Code (e.g. FG-0001)..."
                    className={`w-full pl-9 pr-8 py-2.5 rounded-xl border outline-none text-xs transition-colors ${
                      fieldErrors.memberId
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500'
                        : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                    }`}
                  />
                  {memberSearchQuery && (
                    <button
                      type="button"
                      onClick={() => setMemberSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter Pills */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  <button
                    type="button"
                    onClick={() => setMemberFilterStatus('all')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition ${
                      memberFilterStatus === 'all'
                        ? 'bg-[#171717] text-white shadow-xs'
                        : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                    }`}
                  >
                    All
                  </button>
                  <button
                    type="button"
                    onClick={() => setMemberFilterStatus('active')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
                      memberFilterStatus === 'active'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    Active Members
                  </button>
                  <button
                    type="button"
                    onClick={() => setMemberFilterStatus('expired')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
                      memberFilterStatus === 'expired'
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-red-50 text-red-700 hover:bg-red-100'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Expired
                  </button>
                </div>

                {/* Member Results List Box */}
                <div className="max-h-48 sm:max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white divide-y divide-gray-100 shadow-xs">
                  {isSearchingMembers ? (
                    <div className="p-4 text-center text-gray-400 text-xs flex items-center justify-center gap-2">
                      <div className="w-3.5 h-3.5 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin" />
                      <span>Searching members...</span>
                    </div>
                  ) : memberList.length === 0 ? (
                    <div className="p-4 text-center text-gray-400 text-xs">
                      No members found matching &quot;{memberSearchQuery}&quot;. Try searching by phone or code.
                    </div>
                  ) : (
                    memberList.map((m) => {
                      const isExpired = m.status === 'expired';
                      const planName = m.currentSubscriptionId?.planNameSnapshot;
                      return (
                        <div
                          key={m._id}
                          onClick={() => handleSelectMember(m)}
                          className="p-2.5 hover:bg-orange-50/50 cursor-pointer flex items-center justify-between gap-3 transition-colors group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                                isExpired ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {m.name.slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="font-bold text-gray-900 group-hover:text-[#FF7A00] transition-colors truncate">
                                  {m.name}
                                </span>
                                <span className="text-[10px] font-mono text-gray-400 bg-gray-100 px-1 rounded">
                                  {m.memberCode}
                                </span>
                              </div>
                              <div className="text-[10px] text-gray-400 flex items-center gap-2">
                                <span className="font-mono">{m.phone}</span>
                                {planName && <span>• {planName}</span>}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                isExpired ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'
                              }`}
                            >
                              {m.status}
                            </span>
                            <ChevronRight className="w-3.5 h-3.5 text-gray-300 group-hover:text-[#FF7A00] transition-colors" />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {fieldErrors.memberId && (
              <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                <span>⚠️</span> {fieldErrors.memberId}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Amount (₹) *</label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="1200"
                  value={formData.amount}
                  onChange={(e) => {
                    setFormData({ ...formData, amount: e.target.value.replace(/\D/g, '') });
                    if (fieldErrors.amount) setFieldErrors((prev) => ({ ...prev, amount: '' }));
                  }}
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border outline-none transition-colors ${
                    fieldErrors.amount
                      ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                      : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                  }`}
                />
              </div>
              {fieldErrors.amount && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                  <span>⚠️</span> {fieldErrors.amount}
                </p>
              )}
            </div>

            <div>
              <Select
                label="Payment Method *"
                value={formData.paymentMethod}
                options={[
                  { value: 'upi', label: 'UPI (GPay / PhonePe / Paytm)' },
                  { value: 'cash', label: 'Cash' },
                  { value: 'card', label: 'Card (Debit / Credit)' },
                  { value: 'bank_transfer', label: 'Bank Transfer' },
                  { value: 'other', label: 'Other' },
                ]}
                onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Payment Date</label>
              <input
                type="date"
                value={formData.paymentDate}
                onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Txn Reference (Opt)</label>
              <input
                type="text"
                placeholder="e.g. UPI Ref #4819"
                value={formData.transactionReference}
                onChange={(e) => setFormData({ ...formData, transactionReference: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Notes</label>
            <textarea
              rows={2}
              placeholder="e.g. Part payment or advance renewed fee..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
            />
          </div>
        </div>

        <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
          <Button type="button" variant="secondary" size="md" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={isSubmitting}
          >
            Record Payment
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default RecordPaymentModal;
