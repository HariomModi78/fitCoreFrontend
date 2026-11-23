import React, { useState } from 'react';
import { X, User, Phone, Mail, Calendar, Layers, IndianRupee } from 'lucide-react';
import Button from '../ui/Button';
import apiClient from '../../api/apiClient';
import { useQueryClient } from '@tanstack/react-query';

export const AddMemberModal = ({ isOpen, onClose, plans = [] }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    email: '',
    gender: 'male',
    planId: plans[0]?._id || '',
    joiningDate: new Date().toISOString().split('T')[0],
    amountPaid: '',
    paymentMethod: 'cash',
    notes: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim() || !formData.phone.trim()) {
      setError('Please provide at least member name and phone number');
      return;
    }

    try {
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

      // 2. Assign Subscription if plan is selected
      if (formData.planId) {
        await apiClient.post('/subscriptions', {
          memberId: newMember._id,
          planId: formData.planId,
          startDate: formData.joiningDate,
          amountPaid: parseFloat(formData.amountPaid) || 0,
          paymentMethod: formData.paymentMethod,
        });
      }

      // Refresh cache across members, dashboard, plans, payments
      queryClient.invalidateQueries(['members']);
      queryClient.invalidateQueries(['dashboardSummary']);
      queryClient.invalidateQueries(['payments']);
      queryClient.invalidateQueries(['plans']);

      onClose();
    } catch (err) {
      setError(err.message || 'Failed to register member');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-gray-100 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div>
            <h3 className="text-lg font-bold text-[#171717]">Register New Member</h3>
            <p className="text-xs text-gray-400">Gym code will be generated automatically</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-gray-400 hover:text-[#171717] hover:bg-gray-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4 text-xs">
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
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Phone Number *</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  required
                  placeholder="e.g. 9876543210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                />
              </div>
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
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Gender</label>
              <select
                value={formData.gender}
                onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Assign Membership Plan</label>
              <div className="relative">
                <select
                  value={formData.planId}
                  onChange={(e) => {
                    const selected = plans.find((p) => p._id === e.target.value);
                    setFormData({
                      ...formData,
                      planId: e.target.value,
                      amountPaid: selected ? String(selected.price) : formData.amountPaid,
                    });
                  }}
                  className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                >
                  <option value="">No Plan (Add Later)</option>
                  {plans.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} — ₹{p.price.toLocaleString()} ({p.duration} {p.durationUnit})
                    </option>
                  ))}
                </select>
              </div>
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
            <div className="p-4 rounded-2xl bg-orange-50/60 border border-orange-100 space-y-3">
              <span className="text-[11px] font-bold text-[#FF7A00] uppercase tracking-wider block">
                Initial Payment Collection
              </span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Amount Paid (₹)</label>
                  <input
                    type="number"
                    placeholder="Enter amount"
                    value={formData.amountPaid}
                    onChange={(e) => setFormData({ ...formData, amountPaid: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white rounded-xl border border-orange-200 focus:border-[#FF7A00] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-medium text-gray-700 mb-1">Payment Method</label>
                  <select
                    value={formData.paymentMethod}
                    onChange={(e) => setFormData({ ...formData, paymentMethod: e.target.value })}
                    className="w-full px-3 py-1.5 bg-white rounded-xl border border-orange-200 focus:border-[#FF7A00] outline-none"
                  >
                    <option value="cash">Cash</option>
                    <option value="upi">UPI (GPay / PhonePe / Paytm)</option>
                    <option value="card">Card (Debit / Credit)</option>
                    <option value="bank_transfer">Bank Transfer</option>
                  </select>
                </div>
              </div>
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

          <div className="pt-4 border-t border-gray-100 flex items-center justify-end gap-3">
            <Button type="button" variant="secondary" size="md" onClick={onClose}>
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
      </div>
    </div>
  );
};

export default AddMemberModal;
