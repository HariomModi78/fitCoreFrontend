import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { X, RotateCw, CheckCircle2, User, Calendar, CreditCard, Tag } from 'lucide-react';
import Button from '../ui/Button';
import apiClient from '../../api/apiClient';

export const RenewMembershipModal = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();

  const [selectedMemberId, setSelectedMemberId] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [startDate, setStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [discountAmount, setDiscountAmount] = useState('0');
  const [discountReason, setDiscountReason] = useState('');
  const [amountPaid, setAmountPaid] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [dueReminderDays, setDueReminderDays] = useState('5');
  const [dueReminderNotes, setDueReminderNotes] = useState('Member promised to pay in 5-6 days');
  const [isReminderEnabled, setIsReminderEnabled] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // 1. Fetch real members
  const { data: membersRes } = useQuery({
    queryKey: ['members', 'for-renewal'],
    queryFn: async () => {
      const res = await apiClient.get('/members?limit=100');
      return res.data;
    },
    enabled: isOpen,
  });

  // 2. Fetch real plans
  const { data: plansRes } = useQuery({
    queryKey: ['plans', 'for-renewal'],
    queryFn: async () => {
      const res = await apiClient.get('/membership-plans');
      return res.data;
    },
    enabled: isOpen,
  });

  const members = membersRes?.members || [];
  const plans = plansRes?.plans || [];

  const selectedPlan = plans.find((p) => p._id === selectedPlanId);
  const originalPrice = selectedPlan ? selectedPlan.price : 0;
  const discount = Math.min(originalPrice, Math.max(0, parseFloat(discountAmount) || 0));
  const payableAmount = Math.max(0, originalPrice - discount);
  const currentPaid = Math.max(0, parseFloat(amountPaid) || 0);
  const remainingDue = Math.max(0, payableAmount - currentPaid);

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
    onSuccess: () => {
      queryClient.invalidateQueries(['dashboardSummary']);
      queryClient.invalidateQueries(['members']);
      queryClient.invalidateQueries(['subscriptions']);
      queryClient.invalidateQueries(['payments']);
      queryClient.invalidateQueries(['notifications']);
      setSuccessMsg('Membership renewed successfully!');
      setTimeout(() => {
        setSuccessMsg('');
        onClose();
        resetForm();
      }, 1500);
    },
    onError: (err) => {
      setErrorMsg(err.response?.data?.message || 'Failed to renew membership');
    },
  });

  const resetForm = () => {
    setSelectedMemberId('');
    setSelectedPlanId('');
    setDiscountAmount('0');
    setDiscountReason('');
    setAmountPaid('');
    setDueReminderDays('5');
    setDueReminderNotes('Member promised to pay in 5-6 days');
    setIsReminderEnabled(true);
    setErrorMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!selectedMemberId) {
      setErrorMsg('Please select a member to renew.');
      return;
    }
    if (!selectedPlanId) {
      setErrorMsg('Please select a membership plan.');
      return;
    }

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto text-xs flex-1">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 font-medium">
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Member Selection */}
          <div>
            <label className="block text-gray-700 font-semibold mb-1">Select Member *</label>
            <select
              required
              value={selectedMemberId}
              onChange={(e) => setSelectedMemberId(e.target.value)}
              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none text-xs"
            >
              <option value="">-- Choose Member --</option>
              {members.map((m) => (
                <option key={m._id} value={m._id}>
                  {m.name} ({m.memberCode}) • {m.phone} [{m.status}]
                </option>
              ))}
            </select>
          </div>

          {/* Plan Selection */}
          <div>
            <label className="block text-gray-700 font-semibold mb-1">New Membership Plan *</label>
            <select
              required
              value={selectedPlanId}
              onChange={(e) => handlePlanChange(e.target.value)}
              className="w-full px-3 py-2.5 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none text-xs"
            >
              <option value="">-- Choose Plan --</option>
              {plans.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name} ({p.duration} {p.durationUnit}) - ₹{p.price.toLocaleString()}
                </option>
              ))}
            </select>
          </div>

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
                type="number"
                min="0"
                value={discountAmount}
                onChange={(e) => {
                  setDiscountAmount(e.target.value);
                  const d = Math.min(originalPrice, parseFloat(e.target.value) || 0);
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
                type="number"
                min="0"
                value={amountPaid}
                onChange={(e) => setAmountPaid(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none text-xs"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="w-full px-3 py-2.5 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none text-xs"
              >
                <option value="cash">Cash</option>
                <option value="upi">UPI</option>
                <option value="card">Card / POS</option>
                <option value="bank_transfer">Bank Transfer</option>
              </select>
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
            <div className="p-4 bg-amber-50/80 border border-amber-200 rounded-2xl space-y-3 animate-fade-in">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
                  <span className="font-bold text-amber-950 text-xs">
                    Remaining Due: ₹{remainingDue.toLocaleString()} (Partially Paid)
                  </span>
                </div>
                <label className="flex items-center gap-1.5 cursor-pointer text-[11px] font-bold text-amber-900 select-none">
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
                    <div className="flex items-center gap-1.5">
                      {[3, 5, 7, 10].map((d) => (
                        <button
                          type="button"
                          key={d}
                          onClick={() => setDueReminderDays(String(d))}
                          className={`px-3 py-1 rounded-lg text-[11px] font-bold transition-all ${
                            dueReminderDays === String(d)
                              ? 'bg-[#171717] text-white shadow-xs'
                              : 'bg-white text-gray-700 border border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {d} Days
                        </button>
                      ))}
                      <div className="flex items-center gap-1 pl-1">
                        <input
                          type="number"
                          min="1"
                          max="60"
                          placeholder="Days"
                          value={dueReminderDays}
                          onChange={(e) => setDueReminderDays(e.target.value)}
                          className="w-16 px-2 py-1 bg-white rounded-lg border border-gray-200 text-center font-bold text-xs outline-none focus:border-[#FF7A00]"
                        />
                        <span className="text-[10px] text-gray-500 font-medium">days</span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-amber-900 mb-1">
                      Promised Note / Reason (e.g. member said "5-6 din main de dunga"):
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Bhai bola 5-6 din main de dunga"
                      value={dueReminderNotes}
                      onChange={(e) => setDueReminderNotes(e.target.value)}
                      className="w-full px-3 py-1.5 bg-white rounded-xl border border-amber-200 focus:border-[#FF7A00] outline-none text-xs"
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px] text-amber-800 bg-amber-100/60 p-2 rounded-xl">
                    <span className="flex items-center gap-1 font-semibold">
                      <span>⏰</span> WhatsApp alert scheduled for:
                    </span>
                    <strong className="text-amber-950">
                      {getComputedReminderDate() || 'Select days'}
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Footer Submit */}
          <div className="pt-3 border-t border-gray-100 flex items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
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
              size="sm"
              isLoading={renewMutation.isPending}
            >
              Confirm Renewal
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RenewMembershipModal;
