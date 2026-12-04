import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  X,
  RotateCw,
  CheckCircle2,
  User,
  Calendar,
  CreditCard,
  Tag,
  Search,
  Check,
  ChevronRight,
  Phone,
  Clock,
  AlertCircle,
  Filter,
} from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import apiClient from '../../api/apiClient';
import useDebounce from '../../hooks/useDebounce';

export const RenewMembershipModal = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();

  const [selectedMember, setSelectedMember] = useState(null);
  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const debouncedSearchQuery = useDebounce(memberSearchQuery, 300);
  const [memberFilterStatus, setMemberFilterStatus] = useState('all'); // 'all' | 'expired' | 'active'

  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [discountAmount, setDiscountAmount] = useState('0');
  const [discountReason, setDiscountReason] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [dueReminderDays, setDueReminderDays] = useState('5');
  const [dueReminderNotes, setDueReminderNotes] = useState('Member promised to pay in 5 days');
  const [isReminderEnabled, setIsReminderEnabled] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const submitLockRef = useRef(false);

  // 1. Dynamic member search query (scalable for 2,000+ members, debounced)
  const { data: memberSearchResults, isLoading: isSearchingMembers } = useQuery({
    queryKey: ['members-search-for-renewal', debouncedSearchQuery, memberFilterStatus],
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

  const members = memberSearchResults || [];

  // 2. Fetch real plans
  const { data: plansRes } = useQuery({
    queryKey: ['plans', 'for-renewal'],
    queryFn: async () => {
      const res = await apiClient.get('/membership-plans');
      return res.data;
    },
    enabled: isOpen,
  });

  const plans = plansRes?.plans || [];

  const selectedPlan = plans.find((p) => p._id === selectedPlanId);
  const originalPrice = selectedPlan ? selectedPlan.price : 0;
  const discount = Math.min(originalPrice, Math.max(0, parseFloat(discountAmount) || 0));
  const payableAmount = Math.max(0, originalPrice - discount);
  const currentPaid = Math.max(0, parseFloat(amountPaid) || 0);
  const remainingDue = Math.max(0, payableAmount - currentPaid);

  const handleDaysChange = (daysVal) => {
    setDueReminderDays(daysVal);
    const parsed = parseInt(daysVal, 10);
    if (!isNaN(parsed) && parsed > 0) {
      setDueReminderNotes(`Member promised to pay in ${parsed} ${parsed === 1 ? 'day' : 'days'}`);
    }
  };

  const getComputedReminderDate = () => {
    const days = parseInt(dueReminderDays, 10);
    if (isNaN(days) || days <= 0) return null;
    const d = new Date();
    d.setDate(d.getDate() + days);
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // Auto-set amountPaid when plan changes
  const handlePlanChange = (pId) => {
    setSelectedPlanId(pId);
    const p = plans.find((item) => item._id === pId);
    if (p) {
      setAmountPaid(String(p.price));
    }
  };

  const renewMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post(`/subscriptions/${selectedMemberId}/renew`, payload);
      return res.data;
    },
    onSuccess: (data) => {
      const renewedSub = data?.subscription;
      const prevStatus = selectedMember?.status || 'upcoming';
      const newStatus = renewedSub?.status || 'active';

      if (renewedSub) {
        queryClient.setQueriesData({ queryKey: ['members'] }, (oldData) => {
          if (!oldData) return oldData;
          const updateMem = (m) => {
            if (m._id !== selectedMemberId) return m;
            return {
              ...m,
              status: newStatus,
              dueAmount: typeof renewedSub.dueAmount === 'number' ? renewedSub.dueAmount : 0,
              currentSubscriptionId: renewedSub,
            };
          };

          if (Array.isArray(oldData)) return oldData.map(updateMem);
          if (oldData.members && Array.isArray(oldData.members)) {
            const updatedCounts = oldData.counts ? { ...oldData.counts } : undefined;
            if (updatedCounts && prevStatus !== newStatus) {
              if (newStatus === 'active') updatedCounts.active = (updatedCounts.active || 0) + 1;
              if (prevStatus === 'expired') {
                updatedCounts.expired = Math.max(0, (updatedCounts.expired || 0) - 1);
              } else if (prevStatus === 'upcoming') {
                updatedCounts.upcoming = Math.max(0, (updatedCounts.upcoming || 0) - 1);
              }
            }
            return {
              ...oldData,
              members: oldData.members.map(updateMem),
              ...(updatedCounts ? { counts: updatedCounts } : {}),
            };
          }
          return oldData;
        });

        queryClient.setQueriesData({ queryKey: ['members-search-for-renewal'] }, (oldData) => {
          if (!Array.isArray(oldData)) return oldData;
          return oldData.map((m) =>
            m._id !== selectedMemberId
              ? m
              : {
                  ...m,
                  status: newStatus,
                  dueAmount: typeof renewedSub.dueAmount === 'number' ? renewedSub.dueAmount : 0,
                  currentSubscriptionId: renewedSub,
                }
          );
        });
      }

      // Update dashboard metrics & status breakdown immediately in memory
      queryClient.setQueriesData({ queryKey: ['dashboardSummary'] }, (oldData) => {
        if (!oldData) return oldData;
        const paid = parseFloat(amountPaid) || 0;
        const becameActive = newStatus === 'active' && prevStatus !== 'active';

        const nextActive = becameActive
          ? (oldData.metrics?.activeMembers || 0) + 1
          : oldData.metrics?.activeMembers || 0;
        const nextExpired =
          becameActive && prevStatus === 'expired'
            ? Math.max(0, (oldData.metrics?.expiredMembers || 0) - 1)
            : oldData.metrics?.expiredMembers || 0;
        const nextPending =
          becameActive && prevStatus !== 'expired'
            ? Math.max(0, (oldData.metrics?.pendingMembers || 0) - 1)
            : oldData.metrics?.pendingMembers || 0;

        const nextBreakdown = Array.isArray(oldData.statusBreakdown)
          ? oldData.statusBreakdown.map((item) => {
              if (!becameActive) return item;
              if (item.name === 'Active') return { ...item, value: nextActive };
              if (item.name === 'Expired') return { ...item, value: nextExpired };
              if (item.name === 'Pending') return { ...item, value: nextPending };
              return item;
            })
          : oldData.statusBreakdown;

        return {
          ...oldData,
          metrics: {
            ...oldData.metrics,
            activeMembers: nextActive,
            expiredMembers: nextExpired,
            pendingMembers: nextPending,
            revenueThisPeriod: (oldData.metrics?.revenueThisPeriod || 0) + paid,
          },
          statusBreakdown: nextBreakdown,
          recentActivities: [
            {
              id: renewedSub?._id || selectedMemberId,
              title: 'Membership renewed',
              detail: `${selectedMember?.name || 'Member'} (${selectedPlan?.name || 'Plan'})`,
              time: new Date().toISOString(),
            },
            ...(oldData.recentActivities || []).slice(0, 4),
          ],
        };
      });

      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
      queryClient.invalidateQueries({ queryKey: ['members'] });
      queryClient.invalidateQueries({ queryKey: ['members-search-for-renewal'] });
      queryClient.invalidateQueries({ queryKey: ['payments'], refetchType: 'none' });
      queryClient.invalidateQueries({ queryKey: ['subscriptions'], refetchType: 'none' });
      setSuccessMsg('Membership renewed successfully!');
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
        resetForm();
      }, 1500);
    },
    onError: (err) => {
      submitLockRef.current = false;
      setErrorMsg(err.message || err.response?.data?.message || 'Failed to renew membership');
    },
  });

  const resetForm = () => {
    submitLockRef.current = false;
    setSelectedMember(null);
    setSelectedMemberId('');
    setMemberSearchQuery('');
    setMemberFilterStatus('all');
    setSelectedPlanId('');
    setDiscountAmount('0');
    setDiscountReason('');
    setAmountPaid('');
    setDueReminderDays('5');
    setDueReminderNotes('Member promised to pay in 5 days');
    setIsReminderEnabled(true);
    setFieldErrors({});
    setErrorMsg('');
  };

  const handleSelectMember = (member) => {
    setSelectedMember(member);
    setSelectedMemberId(member._id);
    if (fieldErrors.memberId) setFieldErrors((prev) => ({ ...prev, memberId: '' }));

    // Smart expiry & start date pre-fill:
    // If active and endDate in the future, start renewal day after current subscription ends
    const sub = member.currentSubscriptionId;
    if (sub && sub.endDate) {
      const end = new Date(sub.endDate);
      const today = new Date();
      if (end > today) {
        end.setDate(end.getDate() + 1);
        setStartDate(end.toISOString().split('T')[0]);
      } else {
        setStartDate(today.toISOString().split('T')[0]);
      }
    } else {
      setStartDate(new Date().toISOString().split('T')[0]);
    }

    // Auto-match existing plan
    if (sub?.planNameSnapshot && plans.length > 0) {
      const matched = plans.find(
        (p) => p.name.toLowerCase() === sub.planNameSnapshot.toLowerCase()
      );
      if (matched) {
        handlePlanChange(matched._id);
      }
    }
  };

  const handleClearMember = () => {
    setSelectedMember(null);
    setSelectedMemberId('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (submitLockRef.current || renewMutation.isPending || successMsg) return;
    setErrorMsg('');

    const newErrors = {};
    if (!selectedMemberId) {
      newErrors.memberId = 'Please select a member to renew';
    }
    if (!selectedPlanId) {
      newErrors.planId = 'Please select a membership plan';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    submitLockRef.current = true;
    renewMutation.mutate({
      planId: selectedPlanId,
      renewalStartDate: startDate,
      discountAmount: parseFloat(discountAmount) || 0,
      discountReason,
      amountPaid: parseFloat(amountPaid) || 0,
      paymentMethod,
      dueReminderDays: remainingDue > 0 && isReminderEnabled ? parseInt(dueReminderDays, 10) : null,
      dueReminderNotes: remainingDue > 0 && isReminderEnabled ? dueReminderNotes : '',
    });
  };

  if (!isOpen) return null;

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        resetForm();
        onClose();
      }}
      maxWidth="max-w-lg"
    >
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center">
            <RotateCw className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#171717]">Renew Membership</h3>
            <p className="text-xs text-gray-500">Extend subscription and collect payment</p>
          </div>
        </div>
        <button
          onClick={() => {
            resetForm();
            onClose();
          }}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Form Body */}
      <form noValidate onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="p-4 sm:p-5 space-y-4 overflow-y-auto text-xs flex-1 min-h-0 overscroll-contain max-h-[calc(100dvh-130px)] sm:max-h-[calc(88dvh-130px)]">
          {errorMsg && (
            <div role="alert" className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 font-medium">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Member Selection - Searchable Combobox for 2,000+ members */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-gray-700 font-semibold">
                Select Member to Renew *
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
                    onClick={() => setMemberFilterStatus('expired')}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition flex items-center gap-1 ${
                      memberFilterStatus === 'expired'
                        ? 'bg-red-600 text-white shadow-xs'
                        : 'bg-red-50 text-red-700 hover:bg-red-100'
                    }`}
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
                    Expired (Needs Renewal)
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
                </div>

                {/* Member Results List Box */}
                <div className="max-h-48 sm:max-h-52 overflow-y-auto rounded-xl border border-gray-200 bg-white divide-y divide-gray-100 shadow-xs">
                  {isSearchingMembers ? (
                    <div className="p-4 text-center text-gray-400 text-xs flex items-center justify-center gap-2">
                      <div className="w-3.5 h-3.5 border-2 border-[#FF7A00] border-t-transparent rounded-full animate-spin" />
                      <span>Searching members...</span>
                    </div>
                  ) : members.length === 0 ? (
                    <div className="p-4 text-center text-gray-400 text-xs">
                      No members found matching &quot;{memberSearchQuery}&quot;. Try searching by phone or code.
                    </div>
                  ) : (
                    members.map((m) => {
                      const isExpired = m.status === 'expired';
                      const planName = m.currentSubscriptionId?.planNameSnapshot;
                      return (
                        <div
                          key={m._id}
                          onClick={() => handleSelectMember(m)}
                          className="p-2.5 hover:bg-orange-50/50 cursor-pointer flex items-center justify-between gap-3 transition-colors group"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                              isExpired ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'
                            }`}>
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
                                isExpired
                                  ? 'bg-red-100 text-red-700'
                                  : 'bg-emerald-100 text-emerald-800'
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

          {/* Plan Selection */}
          <Select
            label="New Membership Plan *"
            placeholder="-- Choose Plan --"
            value={selectedPlanId}
            error={fieldErrors.planId}
            options={plans.map((p) => ({
              value: p._id,
              label: `${p.name} — ₹${p.price.toLocaleString()}`,
              sublabel: `${p.duration} ${p.duration === 1 ? (p.durationUnit || 'months').replace(/s$/, '') : p.durationUnit} Duration`,
              badge: `₹${p.price.toLocaleString()}`,
            }))}
            onChange={(e) => {
              handlePlanChange(e.target.value);
              if (fieldErrors.planId) setFieldErrors((prev) => ({ ...prev, planId: '' }));
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Renewal Start Date</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none text-xs"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Discount Amount (₹)</label>
              <input
                type="text"
                inputMode="numeric"
                value={discountAmount}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, '');
                  setDiscountAmount(val);
                  const d = Math.min(originalPrice, parseFloat(val) || 0);
                  setAmountPaid(String(Math.max(0, originalPrice - d)));
                }}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none text-xs"
              />
            </div>
          </div>

          {/* Pricing Summary */}
          {selectedPlan && (
            <div className="p-3.5 bg-gray-50 rounded-xl border border-gray-200 space-y-1">
              <div className="flex justify-between text-gray-600">
                <span>Plan Price:</span>
                <span>₹{originalPrice.toLocaleString()}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-600">
                  <span>Discount:</span>
                  <span>-₹{discount.toLocaleString()}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-gray-900 pt-1 border-t border-gray-200">
                <span>Total Payable:</span>
                <span className="text-[#FF7A00]">₹{payableAmount.toLocaleString()}</span>
              </div>
            </div>
          )}

          {/* Initial Payment */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Initial Payment (₹)</label>
              <input
                type="text"
                inputMode="numeric"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value.replace(/\D/g, ''))}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none text-xs"
              />
            </div>

            <div>
              <Select
                label="Payment Method"
                value={paymentMethod}
                options={[
                  { value: 'cash', label: 'Cash' },
                  { value: 'upi', label: 'UPI (GPay / PhonePe / Paytm)' },
                  { value: 'card', label: 'Card / POS' },
                  { value: 'bank_transfer', label: 'Bank Transfer' },
                ]}
                onChange={(e) => setPaymentMethod(e.target.value)}
              />
            </div>
          </div>

          {/* Overpaid Advance Balance Alert */}
          {currentPaid > payableAmount && (
            <div className="p-4 bg-blue-50/80 border border-blue-200 rounded-2xl space-y-1.5 animate-fade-in text-xs text-blue-900">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                <span className="font-bold text-xs sm:text-sm">
                  Advance Credit Balance: ₹{(currentPaid - payableAmount).toLocaleString()}
                </span>
              </div>
              <p className="text-[11px] text-blue-700">
                The member is paying ₹{(currentPaid - payableAmount).toLocaleString()} in advance. This advance credit will show as a negative due balance on their account.
              </p>
            </div>
          )}

          {/* Remaining Balance & Due Reminder Alert */}
          {remainingDue > 0 && (
            <div className="p-3.5 sm:p-4 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-3 animate-fade-in">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse shrink-0" />
                  <span className="font-bold text-amber-950 text-xs">
                    Remaining Due: ₹{remainingDue.toLocaleString()}{' '}
                    <span className="text-amber-700 font-semibold">(Partially Paid)</span>
                  </span>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer text-xs font-bold text-amber-900 select-none shrink-0">
                  <input
                    type="checkbox"
                    checked={isReminderEnabled}
                    onChange={(e) => setIsReminderEnabled(e.target.checked)}
                    className="rounded border-amber-300 text-[#FF7A00] focus:ring-[#FF7A00]"
                  />
                  <span>Schedule Due Reminder</span>
                </label>
              </div>

              {isReminderEnabled && (
                <div className="space-y-2.5 pt-2 border-t border-amber-200 text-xs">
                  <div>
                    <label className="block text-[11px] font-bold text-amber-950 mb-1.5">
                      Send WhatsApp Due Notification After:
                    </label>
                    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                      {[3, 5, 7, 10].map((d) => (
                        <button
                          type="button"
                          key={d}
                          onClick={() => handleDaysChange(String(d))}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
                            dueReminderDays === String(d)
                              ? 'bg-[#171717] text-white shadow-xs'
                              : 'bg-white text-gray-700 border border-amber-200 hover:bg-amber-100/50'
                          }`}
                        >
                          {d} Days
                        </button>
                      ))}
                      <div className="flex items-center gap-1.5 bg-white border border-amber-200 rounded-xl px-2.5 py-1 shadow-2xs">
                        <input
                          type="text"
                          inputMode="numeric"
                          placeholder="Days"
                          value={dueReminderDays}
                          onChange={(e) => handleDaysChange(e.target.value.replace(/\D/g, '').slice(0, 3))}
                          className="w-10 text-center font-bold text-xs outline-none text-gray-800 bg-transparent"
                        />
                        <span className="text-[11px] text-gray-400 font-medium">days</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-amber-900 mb-1">
                      Promised Note / Reason (e.g. member said &quot;5-6 din main de dunga&quot;):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Member promised to pay in 5 days"
                      value={dueReminderNotes}
                      onChange={(e) => setDueReminderNotes(e.target.value)}
                      className="w-full px-3 py-2 bg-white rounded-xl border border-amber-200/90 focus:border-[#FF7A00] outline-none text-xs"
                    />
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 text-[11px] text-amber-900 bg-amber-100/70 p-2.5 rounded-xl">
                    <span className="flex items-center gap-1.5 font-semibold">
                      <span>⏰</span> WhatsApp alert scheduled for:
                    </span>
                    <strong className="text-amber-950 font-bold bg-white/70 px-2 py-0.5 rounded-md border border-amber-200/50 self-start sm:self-auto">
                      {getComputedReminderDate() || 'Select days'}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer Submit */}
        <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-3 shrink-0 mt-auto">
          <Button
            type="button"
            variant="secondary"
            size="md"
            disabled={renewMutation.isPending || Boolean(successMsg)}
            onClick={() => {
              resetForm();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="md"
            isLoading={renewMutation.isPending}
            disabled={renewMutation.isPending || Boolean(successMsg)}
          >
            {renewMutation.isPending
              ? 'Renewing...'
              : successMsg
              ? 'Renewed!'
              : 'Confirm Renewal'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default RenewMembershipModal;
