import React, { useState } from 'react';
import { X, Layers, IndianRupee, Clock, Tag } from 'lucide-react';
import Button from '../ui/Button';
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
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim() || !formData.duration || !formData.price) {
      setError('Plan name, duration, and price are required');
      return;
    }

    try {
      setIsSubmitting(true);
      await apiClient.post('/membership-plans', {
        name: formData.name,
        duration: parseInt(formData.duration),
        durationUnit: formData.durationUnit,
        price: parseFloat(formData.price),
        description: formData.description,
      });

      queryClient.invalidateQueries(['plans']);
      queryClient.invalidateQueries(['dashboardSummary']);
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to create plan');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-gray-100 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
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
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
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
                required
                placeholder="e.g. 3 Months Transformation"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Duration *</label>
              <input
                type="number"
                min="1"
                required
                value={formData.duration}
                onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              />
            </div>
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Duration Unit</label>
              <select
                value={formData.durationUnit}
                onChange={(e) => setFormData({ ...formData, durationUnit: e.target.value })}
                className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              >
                <option value="days">Days</option>
                <option value="weeks">Weeks</option>
                <option value="months">Months</option>
                <option value="years">Years</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-gray-700 mb-1">Plan Price (₹) *</label>
            <div className="relative">
              <IndianRupee className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="number"
                min="0"
                required
                placeholder="e.g. 3000"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
              />
            </div>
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
              Create Plan
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreatePlanModal;
