import React, { useState, useRef } from 'react';
import { X, Layers, IndianRupee, Clock, Tag } from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import apiClient from '../../api/apiClient';
import { useQueryClient } from '@tanstack/react-query';

export const CreatePlanModal = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();
  const [formData, setFormData] = useState({
    name: '',
    duration: '1',
    durationUnit: 'months',
    price: '',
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
    if (!formData.name.trim()) {
      newErrors.name = 'Please enter plan name';
    }
    if (!formData.duration || parseInt(formData.duration, 10) <= 0) {
      newErrors.duration = 'Please enter a valid duration';
    }
    if (!formData.price || parseFloat(formData.price) <= 0) {
      newErrors.price = 'Please enter plan price';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    try {
      submitLockRef.current = true;
      setIsSubmitting(true);
      const res = await apiClient.post('/membership-plans', {
        name: formData.name,
        duration: parseInt(formData.duration),
        durationUnit: formData.durationUnit,
        price: parseFloat(formData.price),
        description: formData.description,
      });

      const newPlan = res?.data;
      if (newPlan) {
        const planWithCount = {
          ...newPlan,
          enrollments: 0,
        };

        queryClient.setQueriesData({ queryKey: ['plans'] }, (oldData) => {
          if (!oldData) {
            return {
              plans: [planWithCount],
              stats: {
                totalPlans: 1,
                activePlans: 1,
                totalEnrollments: 0,
              },
            };
          }

          const existingPlans = Array.isArray(oldData.plans) ? oldData.plans : [];
          return {
            ...oldData,
            plans: [planWithCount, ...existingPlans],
            stats: {
              ...oldData.stats,
              totalPlans: (oldData.stats?.totalPlans || 0) + 1,
              activePlans: (oldData.stats?.activePlans || 0) + 1,
            },
          };
        });
      }

      // Mark dashboardSummary as stale without triggering an immediate GET right now
      queryClient.invalidateQueries({ queryKey: ['dashboardSummary'], refetchType: 'none' });

      // Reset form
      setFormData({
        name: '',
        duration: '1',
        durationUnit: 'months',
        price: '',
        description: '',
      });

      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create plan');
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
          <h3 className="text-lg font-bold text-[#171717]">Create Membership Plan</h3>
          <p className="text-xs text-gray-400">Define custom duration & pricing</p>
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
            <label className="block font-semibold text-gray-700 mb-1">Plan Name *</label>
            <div className="relative">
              <Tag className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="e.g. 3 Months Transformation"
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

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Duration *</label>
              <input
                type="text"
                inputMode="numeric"
                value={formData.duration}
                onChange={(e) => {
                  setFormData({ ...formData, duration: e.target.value.replace(/\D/g, '') });
                  if (fieldErrors.duration) setFieldErrors((prev) => ({ ...prev, duration: '' }));
                }}
                className={`w-full px-3 py-2 rounded-xl border outline-none transition-colors ${
                  fieldErrors.duration
                    ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                    : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                }`}
              />
              {fieldErrors.duration && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                  <span>⚠️</span> {fieldErrors.duration}
                </p>
              )}
            </div>
            <div>
              <Select
                label="Duration Unit"
                value={formData.durationUnit}
                options={[
                  { value: 'days', label: 'Days' },
                  { value: 'weeks', label: 'Weeks' },
                  { value: 'months', label: 'Months' },
                  { value: 'years', label: 'Years' },
                ]}
                onChange={(e) => setFormData({ ...formData, durationUnit: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Plan Price (₹) *</label>
            <div className="relative">
              <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                inputMode="numeric"
                placeholder="e.g. 3000"
                value={formData.price}
                onChange={(e) => {
                  setFormData({ ...formData, price: e.target.value.replace(/\D/g, '') });
                  if (fieldErrors.price) setFieldErrors((prev) => ({ ...prev, price: '' }));
                }}
                className={`w-full pl-9 pr-3 py-2 rounded-xl border outline-none transition-colors ${
                  fieldErrors.price
                    ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                    : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                }`}
              />
            </div>
            {fieldErrors.price && (
              <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                <span>⚠️</span> {fieldErrors.price}
              </p>
            )}
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Description</label>
            <textarea
              rows={2}
              placeholder="e.g. Includes cardio, weight training, and steam bath access..."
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
            Create Plan
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default CreatePlanModal;
