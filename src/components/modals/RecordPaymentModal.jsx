import React, { useState, useEffect } from 'react';
import { X, User, IndianRupee, CreditCard, Calendar, FileText } from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import apiClient from '../../api/apiClient';
import { useQueryClient } from '@tanstack/react-query';

export const RecordPaymentModal = ({
  isOpen,
  onClose,
  members = [],
  initialMemberId = '',
  initialAmount = '',
}) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    memberId: initialMemberId || members[0]?._id || '',
    amount: initialAmount ? String(initialAmount) : '',
    paymentMethod: 'upi',
    transactionReference: '',
    paymentDate: new Date().toISOString().split('T')[0],
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setFormData((prev) => ({
        ...prev,
        memberId: initialMemberId || prev.memberId || members[0]?._id || '',
        amount: initialAmount ? String(initialAmount) : prev.amount,
      }));
      setFieldErrors({});
    }
  }, [isOpen, initialMemberId, initialAmount, members]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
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
      setIsSubmitting(true);
      await apiClient.post('/payments', {
        memberId: formData.memberId,
        amount: parseFloat(formData.amount),
        paymentMethod: formData.paymentMethod,
        transactionReference: formData.transactionReference,
        paymentDate: formData.paymentDate,
        notes: formData.notes,
      });

      queryClient.invalidateQueries(['payments']);
      queryClient.invalidateQueries(['dashboardSummary']);
      queryClient.invalidateQueries(['members']);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record payment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-md">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 sm:py-5 border-b border-gray-100 shrink-0">
        <div>
          <h3 className="text-lg font-bold text-[#171717]">Record Payment</h3>
          <p className="text-xs text-gray-400">Generates unique gym receipt number</p>
        </div>
        <button
          onClick={onClose}
          className="p-2 rounded-xl text-gray-400 hover:text-[#171717] hover:bg-gray-100"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Form Body */}
      <form noValidate onSubmit={handleSubmit} className="flex flex-col flex-1 min-h-0 overflow-hidden">
        <div className="p-4 sm:p-6 space-y-4 text-xs overflow-y-auto flex-1 min-h-0 overscroll-contain">
          {error && (
            <div className="p-3 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          <div>
            <Select
              label="Select Member *"
              placeholder="Choose a member..."
              value={formData.memberId}
              error={fieldErrors.memberId}
              options={members.map((m) => ({
                value: m._id,
                label: `${m.name} (${m.memberCode})`,
                sublabel: m.phone,
                badge: m.status,
              }))}
              onChange={(e) => {
                setFormData({ ...formData, memberId: e.target.value });
                if (fieldErrors.memberId) setFieldErrors((prev) => ({ ...prev, memberId: '' }));
              }}
            />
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
