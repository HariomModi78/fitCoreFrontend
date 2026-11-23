import React, { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { X, ShieldPlus, Check, IndianRupee, Clock, Tag } from 'lucide-react';
import Button from '../ui/Button';
import apiClient from '../../api/apiClient';

export const SuperadminPlanModal = ({ isOpen, onClose }) => {
  const queryClient = useQueryClient();

  const [name, setName] = useState('');
  const [duration, setDuration] = useState('1');
  const [durationUnit, setDurationUnit] = useState('months');
  const [price, setPrice] = useState('799');
  const [description, setDescription] = useState('');
  const [badge, setBadge] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const createPlanMutation = useMutation({
    mutationFn: async (payload) => {
      const res = await apiClient.post('/saas/plans', payload);
      return res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries(['saasPlans']);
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
    setErrorMsg('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !price || !duration) {
      setErrorMsg('Please enter plan name, duration, and price.');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl border border-gray-100 flex flex-col">
        {/* Header */}
        <div className="p-5 border-b border-gray-100 flex items-center justify-between">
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-red-50 text-red-700 border border-red-200 font-medium">
              {errorMsg}
            </div>
          )}

          <div>
            <label className="block text-gray-700 font-semibold mb-1">Plan Name *</label>
            <input
              type="text"
              required
              placeholder="e.g. 6 Months Pro License"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Duration *</label>
              <input
                type="number"
                min="1"
                required
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              />
            </div>

            <div>
              <label className="block text-gray-700 font-semibold mb-1">Duration Unit</label>
              <select
                value={durationUnit}
                onChange={(e) => setDurationUnit(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              >
                <option value="days">Days</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-gray-700 font-semibold mb-1">Price (₹ INR) *</label>
              <input
                type="number"
                min="0"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              />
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
              isLoading={createPlanMutation.isPending}
            >
              Create Plan
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SuperadminPlanModal;
