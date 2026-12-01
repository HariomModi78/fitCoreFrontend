import React, { useState, useRef } from 'react';
import { X, Receipt, IndianRupee, Tag, Calendar } from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import apiClient from '../../api/apiClient';
import { useQueryClient } from '@tanstack/react-query';

export const AddExpenseModal = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    title: '',
    category: 'rent',
    amount: '',
    date: new Date().toISOString().split('T')[0],
    description: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting || submitLockRef.current) return;
    setError('');

    const newErrors = {};
    if (!formData.title.trim()) {
      newErrors.title = 'Please enter expense title';
    }
    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      newErrors.amount = 'Please enter valid expense amount';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    try {
      submitLockRef.current = true;
      setIsSubmitting(true);
      const res = await apiClient.post('/expenses', {
        title: formData.title,
        category: formData.category,
        amount: parseFloat(formData.amount),
        date: formData.date,
        description: formData.description,
      });

      const newExpense = res?.data;
      if (newExpense) {
        queryClient.setQueriesData({ queryKey: ['expenses'] }, (oldData) => {
          if (!oldData) {
            return {
              expenses: [newExpense],
              summary: {
                totalThisMonth: Number(newExpense.amount) || 0,
                totalToday: Number(newExpense.amount) || 0,
                categoryBreakdown: { [newExpense.category || 'other']: Number(newExpense.amount) || 0 },
              },
            };
          }

          const existingExpenses = Array.isArray(oldData.expenses) ? oldData.expenses : [];
          const newAmount = Number(newExpense.amount) || 0;
          const newCat = newExpense.category || 'other';

          const currentBreakdown = oldData.summary?.categoryBreakdown || {};
          const updatedBreakdown = {
            ...currentBreakdown,
            [newCat]: (Number(currentBreakdown[newCat]) || 0) + newAmount,
          };

          return {
            ...oldData,
            expenses: [newExpense, ...existingExpenses],
            summary: {
              ...oldData.summary,
              totalThisMonth: (Number(oldData.summary?.totalThisMonth) || 0) + newAmount,
              totalToday: (Number(oldData.summary?.totalToday) || 0) + newAmount,
              categoryBreakdown: updatedBreakdown,
            },
          };
        });
      }

      // Mark financial reports as stale without triggering any GET requests right now
      queryClient.invalidateQueries({ queryKey: ['financialReport'], refetchType: 'none' });

      // Reset form
      setFormData({
        title: '',
        category: 'rent',
        amount: '',
        date: new Date().toISOString().split('T')[0],
        description: '',
      });
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to record expense');
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} maxWidth="max-w-md">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 sm:py-5 border-b border-gray-100 shrink-0">
        <div>
          <h3 className="text-lg font-bold text-[#171717]">Log Gym Expense</h3>
          <p className="text-xs text-gray-400">Track operating and maintenance costs</p>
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
            <label className="block font-semibold text-gray-700 mb-1">Expense Title *</label>
            <div className="relative">
              <Tag className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="e.g. Electricity Bill or AC Service"
                value={formData.title}
                onChange={(e) => {
                  setFormData({ ...formData, title: e.target.value });
                  if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: '' }));
                }}
                className={`w-full pl-9 pr-3 py-2 rounded-xl border outline-none transition-colors ${
                  fieldErrors.title
                    ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                    : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                }`}
              />
            </div>
            {fieldErrors.title && (
              <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                <span>⚠️</span> {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <Select
                label="Category *"
                value={formData.category}
                options={[
                  { value: 'rent', label: 'Rent' },
                  { value: 'electricity', label: 'Electricity / Power' },
                  { value: 'equipment', label: 'Equipment Purchase' },
                  { value: 'maintenance', label: 'Maintenance & Repairs' },
                  { value: 'staff_salary', label: 'Staff Salary' },
                  { value: 'cleaning', label: 'Cleaning & Hygiene' },
                  { value: 'marketing', label: 'Marketing / Promotion' },
                  { value: 'other', label: 'Other' },
                ]}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Amount (₹) *</label>
              <div className="relative">
                <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="24000"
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
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Date</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
            />
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Description / Vendor</label>
            <textarea
              rows={2}
              placeholder="e.g. Paid to vendor via NEFT reference..."
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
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
            Save Expense
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default AddExpenseModal;
