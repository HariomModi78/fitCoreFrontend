import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, ShieldPlus, Check, IndianRupee, Clock, Tag } from 'lucide-react';
import Button from '../ui/Button';
import Modal from '../ui/Modal';
import Select from '../ui/Select';
import apiClient from '../../api/apiClient';

export const SuperadminPlanModal = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [duration, setDuration] = useState('1');
  const [durationUnit, setDurationUnit] = useState('months');
  const [price, setPrice] = useState('799');
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [errorMsg, setErrorMsg] = useState('');

  const createPlanMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post('/saas/plans', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saasPlans'] });
      onClose();
      resetForm();
    },
    onError: (err) => {
      setErrorMsg(err.response?.data?.message || 'Failed to create plan');
    },
  });

  const resetForm = () => {
    setName('');
    setDuration('1');
    setDurationUnit('months');
    setPrice('799');
    setDescription('');
    setBadge('');
    setFieldErrors({});
    setErrorMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const newErrors = {};
    if (!name.trim()) newErrors.name = 'Please enter SaaS plan name';
    if (!duration || parseInt(duration, 10) <= 0) newErrors.duration = 'Please enter duration';
    if (!price || parseFloat(price) <= 0) newErrors.price = 'Please enter plan price';

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    createPlanMutation.mutate({
      name,
      duration: parseInt(duration, 10),
      durationUnit,
      price: parseFloat(price),
      description,
      badge,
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
      maxWidth="max-w-md"
    >
      {/* Header */}
      <div className="p-4 sm:p-5 border-b border-gray-100 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#171717] text-[#FF7A00] flex items-center justify-center">
            <ShieldPlus className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#171717]">Create SaaS Plan</h3>
            <p className="text-xs text-gray-500">Superadmin plan configuration in MongoDB</p>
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
        <div className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto flex-1 min-h-0 overscroll-contain">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-gray-700 font-semibold mb-1">Plan Name *</label>
            <input
              type="text"
              placeholder="e.g. 6 Months Pro License"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
              }}
              className={`w-full px-3 py-2 rounded-xl border outline-none transition-colors ${
                fieldErrors.name
                  ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                  : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
              }`}
            />
            {fieldErrors.name && (
              <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                <span>⚠️</span> {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Duration *</label>
              <input
                type="text"
                inputMode="numeric"
                value={duration}
                onChange={(e) => {
                  setDuration(e.target.value.replace(/\D/g, ''));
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
                value={durationUnit}
                options={[
                  { value: 'days', label: 'Days' },
                  { value: 'months', label: 'Months' },
                  { value: 'years', label: 'Years' },
                ]}
                onChange={(e) => setDurationUnit(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Price (₹ INR) *</label>
              <input
                type="text"
                inputMode="numeric"
                value={price}
                onChange={(e) => {
                  setPrice(e.target.value.replace(/\D/g, ''));
                  if (fieldErrors.price) setFieldErrors((prev) => ({ ...prev, price: '' }));
                }}
                className={`w-full px-3 py-2 rounded-xl border outline-none transition-colors ${
                  fieldErrors.price
                    ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                    : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                }`}
              />
              {fieldErrors.price && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                  <span>⚠️</span> {fieldErrors.price}
                </p>
              )}
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Badge (Optional)</label>
              <input
                type="text"
                placeholder="e.g. Best Value"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-gray-700 font-semibold mb-1">Short Description</label>
            <textarea
              rows={2}
              placeholder="e.g. Full automation with WhatsApp renewal alerts"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
            />
          </div>

        </div>

        <div className="p-4 bg-gray-50/80 border-t border-gray-100 flex items-center justify-end gap-2 shrink-0">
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
            isLoading={createPlanMutation.isPending}
          >
            Create Plan
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default SuperadminPlanModal;
