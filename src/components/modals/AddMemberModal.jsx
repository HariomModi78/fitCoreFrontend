import React, { useState, useEffect, useRef } from 'react';
import { X, User, Phone, Mail, Calendar, Layers, IndianRupee } from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import apiClient from '../../api/apiClient';
import { useQueryClient } from '@tanstack/react-query';

export const AddMemberModal = ({ isOpen, onClose, plans = [], onSuccess, onMemberCreated }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    gender: 'male',
    planId: plans[0]?._id || '',
    joiningDate: new Date().toISOString().split('T')[0],
    amountPaid: plans[0] ? String(plans[0].price) : '',
    paymentMethod: 'cash',
    notes: '',
  });
  const [dueReminderDays, setDueReminderDays] = useState('5');
  const [dueReminderNotes, setDueReminderNotes] = useState('Member promised to pay in 5 days');
  const [isReminderEnabled, setIsReminderEnabled] = useState(true);
  const [fieldErrors, setFieldErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [error, setError] = useState('');

  const hasInitializedPlanRef = useRef(Boolean(plans[0]?._id));

  // Keep plan & initial amount synced only when plans first load
  useEffect(() => {
    if (!hasInitializedPlanRef.current && plans.length > 0) {
      hasInitializedPlanRef.current = true;
      setFormData((prev) => ({
        ...prev,
        planId: plans[0]._id,
        amountPaid: prev.amountPaid || String(plans[0].price),
      }));
    }
  }, [plans]);

  if (!isOpen) return null;

  const selectedPlan = plans.find((p) => p._id === formData.planId);
  const planPrice = selectedPlan ? selectedPlan.price : 0;
  const currentPaid = Math.max(0, parseFloat(formData.amountPaid) || 0);
  const remainingDue = formData.planId && planPrice > currentPaid ? planPrice - currentPaid : 0;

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

  const resetForm = () => {
    setFormData({
      name: '',
      phone: '',
      email: '',
      gender: 'male',
      planId: plans[0]?._id || '',
      joiningDate: new Date().toISOString().split('T')[0],
      amountPaid: plans[0] ? String(plans[0].price) : '',
      paymentMethod: 'cash',
      notes: '',
    });
    setDueReminderDays('5');
    setDueReminderNotes('Member promised to pay in 5 days');
    setIsReminderEnabled(true);
    setFieldErrors({});
    setError('');
    hasInitializedPlanRef.current = Boolean(plans[0]?._id);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || submitLockRef.current) return;
    setError('');

    const newErrors = {};
    if (!formData.name.trim()) {
      newErrors.name = 'Please enter member full name';
    }
    if (!formData.phone.trim()) {
      newErrors.phone = 'Please enter mobile number';
    } else if (formData.phone.trim().length < 10) {
      newErrors.phone = 'Phone number must be at least 10 digits';
    }
    if (formData.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    try {
      submitLockRef.current = true;
      setIsSubmitting(true);
      // 1. Create Member
      const memberRes = await apiClient.post('/members', {
        name: formData.name,
        phone: formData.phone,
        email: formData.email,
        gender: formData.gender,
        joiningDate: formData.joiningDate,
        notes: formData.notes,
      });

      const newMember = memberRes.data;
      const finalMember = { ...newMember };

      // 2. Assign Subscription if plan is selected
      if (formData.planId) {
        const subRes = await apiClient.post('/subscriptions', {
          memberId: newMember._id,
          planId: formData.planId,
          startDate: formData.joiningDate,
          amountPaid: parseFloat(formData.amountPaid) || 0,
          paymentMethod: formData.paymentMethod,
          dueReminderDays: remainingDue > 0 && isReminderEnabled ? parseInt(dueReminderDays, 10) : null,
          dueReminderNotes: remainingDue > 0 && isReminderEnabled ? dueReminderNotes : '',
        });

        const createdSub = subRes.data?.subscription;
        if (createdSub) {
          finalMember.currentSubscriptionId = {
            ...createdSub,
            planNameSnapshot: createdSub.planNameSnapshot || selectedPlan?.name || 'Active Plan',
          };
          finalMember.status = createdSub.status || 'active';
          finalMember.dueAmount =
            createdSub.dueAmount !== undefined
              ? createdSub.dueAmount
              : Math.max(0, (createdSub.payableAmount || 0) - (createdSub.amountPaid || 0));
        }
      }

      // 3. Directly update React Query cache across all active member queries so UI updates instantly without refetching
      const activeQueries = queryClient.getQueryCache().findAll({ queryKey: ['members'] });
      activeQueries.forEach((q) => {
        const queryKey = q.queryKey;
        const filterParams = (typeof queryKey[1] === 'object' && queryKey[1] !== null) ? queryKey[1] : {};
        const statusFilter = filterParams.status || 'all';
        const hasSearch = Boolean(filterParams.search && filterParams.search.trim());

        queryClient.setQueryData(queryKey, (oldData) => {
          if (!oldData) return oldData;

          // Direct array of members
          if (Array.isArray(oldData)) {
            const exists = oldData.some((m) => m._id === finalMember._id);
            return exists ? oldData : [finalMember, ...oldData];
          }

          // Standard paginated object: { members: [...], counts: {...}, pagination: {...} }
          if (oldData.members && Array.isArray(oldData.members)) {
            const exists = oldData.members.some((m) => m._id === finalMember._id);
            if (exists) return oldData;

            // Check if member matches current active filters
            const matchesStatus = statusFilter === 'all' || statusFilter === finalMember.status;
            const searchLower = hasSearch ? filterParams.search.toLowerCase() : '';
            const matchesSearch =
              !hasSearch ||
              (finalMember.name && finalMember.name.toLowerCase().includes(searchLower)) ||
              (finalMember.phone && finalMember.phone.includes(searchLower)) ||
              (finalMember.memberCode && finalMember.memberCode.toLowerCase().includes(searchLower));

            const shouldPrepend = matchesStatus && matchesSearch;
            const updatedMembers = shouldPrepend ? [finalMember, ...oldData.members] : oldData.members;
            const memberStatus = finalMember.status || 'upcoming';

            return {
              ...oldData,
              members: updatedMembers,
              counts: {
                ...oldData.counts,
                total: (oldData.counts?.total || 0) + 1,
                active:
                  memberStatus === 'active'
                    ? (oldData.counts?.active || 0) + 1
                    : oldData.counts?.active || 0,
                upcoming:
                  memberStatus === 'upcoming'
                    ? (oldData.counts?.upcoming || 0) + 1
                    : oldData.counts?.upcoming || 0,
                expired: oldData.counts?.expired || 0,
                suspended: oldData.counts?.suspended || 0,
              },
              pagination: oldData.pagination
                ? {
                    ...oldData.pagination,
                    total: shouldPrepend
                      ? (oldData.pagination.total || 0) + 1
                      : oldData.pagination.total || 0,
                    pages: Math.max(
                      1,
                      Math.ceil(
                        ((oldData.pagination.total || 0) + (shouldPrepend ? 1 : 0)) /
                          (oldData.pagination.limit || 10)
                      )
                    ),
                  }
                : oldData.pagination,
            };
          }

          return oldData;
        });
      });

      // Update dashboard summary metrics directly in memory without sending an extra network call
      queryClient.setQueriesData({ queryKey: ['dashboardSummary'] }, (oldData) => {
        if (!oldData) return oldData;
        const paidAmount = formData.planId ? parseFloat(formData.amountPaid) || 0 : 0;
        const isAct = finalMember.status === 'active';
        return {
          ...oldData,
          metrics: {
            ...oldData.metrics,
            totalMembers: (oldData.metrics?.totalMembers || 0) + 1,
            activeMembers: isAct ? (oldData.metrics?.activeMembers || 0) + 1 : (oldData.metrics?.activeMembers || 0),
            pendingMembers: !isAct ? (oldData.metrics?.pendingMembers || 0) + 1 : (oldData.metrics?.pendingMembers || 0),
            revenueThisPeriod: (oldData.metrics?.revenueThisPeriod || 0) + paidAmount,
          },
          recentActivities: [
            {
              id: finalMember._id,
              title: 'New member registered',
              detail: `${finalMember.name} (${finalMember.memberCode || ''})`,
              time: new Date().toISOString(),
            },
            ...(oldData.recentActivities || []).slice(0, 4),
          ],
        };
      });

      // Mark payments stale quietly without firing an immediate network request
      if (formData.planId && parseFloat(formData.amountPaid) > 0) {
        queryClient.invalidateQueries({ queryKey: ['payments'], refetchType: 'none' });
      }

      if (typeof onMemberCreated === 'function') onMemberCreated(finalMember);
      if (typeof onSuccess === 'function') onSuccess(finalMember);

      handleClose();
    } catch (err) {
      setError(err.message || 'Failed to register member');
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} maxWidth="max-w-lg">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 sm:py-5 border-b border-gray-100 shrink-0">
          <div>
            <h3 className="text-lg font-bold text-[#171717]">Register New Member</h3>
            <p className="text-xs text-gray-400">Gym code will be generated automatically</p>
          </div>
          <button
            onClick={handleClose}
            className="p-2 rounded-xl text-gray-400 hover:text-[#171717] hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form noValidate onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="p-4 sm:p-6 overflow-y-auto space-y-4 text-xs flex-1 min-h-0 overscroll-contain">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
                {error}
              </div>
            )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Full Name *</label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="e.g. Ramesh Kumar"
                  value={formData.name}
                  onChange={(e) => {
                    setFormData({ ...formData, name: e.target.value });
                    if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                  }}
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border outline-none transition-colors ${
                    fieldErrors.name
                      ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                      : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                  }`}
                />
              </div>
              {fieldErrors.name && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                  <span>⚠️</span> {fieldErrors.name}
                </p>
              )}
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Phone Number *</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="e.g. 9876543210"
                  maxLength={10}
                  value={formData.phone}
                  onChange={(e) => {
                    setFormData({ ...formData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) });
                    if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                  }}
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border outline-none transition-colors ${
                    fieldErrors.phone
                      ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                      : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                  }`}
                />
              </div>
              {fieldErrors.phone && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                  <span>⚠️</span> {fieldErrors.phone}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  placeholder="e.g. member@email.com"
                  value={formData.email}
                  onChange={(e) => {
                    setFormData({ ...formData, email: e.target.value });
                    if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                  }}
                  className={`w-full pl-9 pr-3 py-2 rounded-xl border outline-none transition-colors ${
                    fieldErrors.email
                      ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                      : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                  }`}
                />
              </div>
              {fieldErrors.email && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                  <span>⚠️</span> {fieldErrors.email}
                </p>
              )}
            </div>

            <div>
              <Select
                label="Gender"
                value={formData.gender}
                options={[
                  { value: 'male', label: 'Male' },
                  { value: 'female', label: 'Female' },
                  { value: 'other', label: 'Other' },
                ]}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <Select
                label="Assign Membership Plan"
                placeholder="No Plan (Add Later)"
                value={formData.planId}
                options={[
                  { value: '', label: 'No Plan (Add Later)' },
                  ...plans.map((p) => ({
                    value: p._id,
                    label: `${p.name} — ₹${p.price.toLocaleString()}`,
                    sublabel: `${p.duration} ${p.durationUnit} Duration`,
                    badge: `₹${p.price.toLocaleString()}`,
                  })),
                ]}
                onChange={(e) => {
                  hasInitializedPlanRef.current = true;
                  const selected = plans.find((p) => p._id === e.target.value);
                  setFormData({
                    ...formData,
                    planId: e.target.value,
                    amountPaid: selected ? String(selected.price) : '',
                  });
                }}
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Joining / Start Date</label>
              <input
                type="date"
                value={formData.joiningDate}
                onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              >
              </input>
            </div>
          </div>

          {formData.planId && (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-100 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-[#FF7A00] uppercase tracking-wider block">
                    Initial Payment Collection
                  </span>
                  {selectedPlan && (
                    <span className="text-[11px] font-semibold text-gray-500">
                      Plan Price: ₹{planPrice.toLocaleString()}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-medium text-gray-700 mb-1">Amount Paid (₹)</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="Enter amount"
                      value={formData.amountPaid}
                      onChange={(e) => setFormData({ ...formData, amountPaid: e.target.value.replace(/\D/g, '') })}
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-orange-200 focus:border-[#FF7A00] outline-none"
                    />
                  </div>
                  <div>
                    <Select
                      label="Payment Method"
                      value={formData.paymentMethod}
                      options={[
                        { value: 'cash', label: 'Cash' },
                        { value: 'upi', label: 'UPI (GPay / PhonePe / Paytm)' },
                        { value: 'card', label: 'Card (Debit / Credit)' },
                        { value: 'bank_transfer', label: 'Bank Transfer' },
                      ]}
                      onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    />
                  </div>
                </div>
              </div>

              {/* Advance Payment Note */}
              {currentPaid > planPrice && (
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl">
                  <p className="text-[11px] text-blue-700">
                    The member is paying ₹{(currentPaid - planPrice).toLocaleString()} in advance. This advance credit will show on their account.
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
          )}

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Notes / Medical / Fitness Goal</label>
            <textarea
              rows={2}
              placeholder="e.g. Weight loss goal, shoulder stiffness notes..."
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
            />
          </div>

          </div>

          <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-3 shrink-0">
            <Button type="button" variant="secondary" size="md" onClick={handleClose}>
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isSubmitting}
            >
              Register & Save
            </Button>
          </div>
        </form>
    </Modal>
  );
};

export default AddMemberModal;
