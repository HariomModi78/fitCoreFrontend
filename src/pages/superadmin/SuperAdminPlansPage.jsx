import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Layers,
  Plus,
  Trash2,
  Pencil,
  Check,
  ShieldPlus,
  IndianRupee,
  Calendar,
  Sparkles,
} from 'lucide-react';
import apiClient from '../../api/apiClient';
import Button from '../../components/ui/Button';
import SuperadminPlanModal from '../../components/modals/SuperadminPlanModal';

export const SuperAdminPlansPage = () => {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  // Fetch plans
  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['saasPlans'],
    queryFn: async () => {
      const res = await apiClient.get('/superadmin/plans');
      return res.data;
    },
  });

  const deletePlanMutation = useMutation({
    mutationFn: async (id) => {
      await apiClient.delete(`/superadmin/plans/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saasPlans'] });
      setSuccessMessage('SaaS Plan removed successfully.');
      setTimeout(() => setSuccessMessage(''), 3000);
    },
  });

  const togglePlanStatusMutation = useMutation({
    mutationFn: async ({ id, isActive }) => {
      await apiClient.patch(`/superadmin/plans/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['saasPlans'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            FitCore SaaS Subscription Plans
          </h1>
          <p className="text-xs sm:text-sm text-gray-400 mt-1">
            Configure subscription tiers, durations, and pricing offered to gym owners nationwide.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingPlan(null);
            setIsModalOpen(true);
          }}
          className="w-full sm:w-auto justify-center px-4 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-2 shadow-lg shadow-indigo-600/20 shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Create New SaaS Plan</span>
        </button>
      </div>

      {successMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
        {isLoading ? (
          <div className="col-span-full py-16 text-center text-gray-500">
            <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
            Loading subscription catalog...
          </div>
        ) : plans.length === 0 ? (
          <div className="col-span-full bg-[#111827] border border-gray-800 rounded-3xl p-8 sm:p-12 text-center text-gray-400 space-y-4">
            <Layers className="w-10 h-10 text-gray-600 mx-auto" />
            <h3 className="text-base font-bold text-white">No SaaS Plans Created Yet</h3>
            <p className="text-xs max-w-sm mx-auto text-gray-500">
              Create your first subscription tier to let gym owners subscribe and upgrade.
            </p>
            <Button
              type="button"
              variant="primary"
              size="md"
              className="bg-indigo-600 hover:bg-indigo-700 text-white border-none mx-auto"
              onClick={() => setIsModalOpen(true)}
            >
              Add First Plan
            </Button>
          </div>
        ) : (
          plans.map((plan) => (
            <div
              key={plan._id}
              className="bg-[#111827] border border-gray-800 rounded-3xl p-6 flex flex-col justify-between space-y-5 hover:border-gray-700 transition relative overflow-hidden"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  {plan.badge ? (
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                      {plan.badge}
                    </span>
                  ) : (
                    <span className="text-[10px] uppercase tracking-wider text-gray-500 font-bold">
                      Standard
                    </span>
                  )}

                  <label className="flex items-center gap-1.5 text-[11px] text-gray-400 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={plan.isActive !== false}
                      onChange={(e) =>
                        togglePlanStatusMutation.mutate({
                          id: plan._id,
                          isActive: e.target.checked,
                        })
                      }
                      className="rounded accent-indigo-600"
                    />
                    <span>{plan.isActive !== false ? 'Active' : 'Disabled'}</span>
                  </label>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-white">{plan.name}</h3>
                  <div className="flex items-baseline gap-2 mt-1 text-white flex-wrap">
                    {plan.originalPrice && plan.originalPrice > plan.price && (
                      <span className="text-sm font-bold text-gray-500 line-through">
                        ₹{Number(plan.originalPrice).toLocaleString('en-IN')}
                      </span>
                    )}
                    <span className="text-2xl font-black">
                      ₹{Number(plan.price).toLocaleString('en-IN')}
                    </span>
                    <span className="text-xs text-gray-400 font-mono">
                      / {plan.duration} {plan.durationUnit || 'months'}
                    </span>
                    {plan.originalPrice && plan.originalPrice > plan.price && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                        {Math.round(((plan.originalPrice - plan.price) / plan.originalPrice) * 100)}% OFF
                      </span>
                    )}
                  </div>
                  {plan.description && (
                    <p className="text-xs text-gray-400 mt-2 line-clamp-2">
                      {plan.description}
                    </p>
                  )}
                </div>

                {/* Features checklist */}
                <div className="pt-3 border-t border-gray-800/80 space-y-1.5 text-xs text-gray-300">
                  {(plan.features && plan.features.length > 0
                    ? plan.features
                    : ['All Core Modules', 'PDF Receipts', 'WhatsApp Expiry Reminders']
                  ).map((f, i) => (
                    <div key={i} className="flex items-center gap-2 text-[11px]">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-gray-800 flex items-center justify-between">
                <span className="text-[10px] text-gray-500 font-mono">
                  ID: {plan._id.slice(-6)}
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPlan(plan);
                      setIsModalOpen(true);
                    }}
                    className="p-1.5 text-gray-400 hover:text-indigo-400 transition"
                    title="Edit Plan"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Delete plan "${plan.name}"?`)) {
                        deletePlanMutation.mutate(plan._id);
                      }
                    }}
                    className="p-1.5 text-gray-500 hover:text-red-400 transition"
                    title="Delete Plan"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Plan creation/edit modal */}
      <SuperadminPlanModal
        isOpen={isModalOpen}
        plan={editingPlan}
        onClose={() => {
          setIsModalOpen(false);
          setEditingPlan(null);
        }}
      />
    </div>
  );
};

export default SuperAdminPlansPage;
