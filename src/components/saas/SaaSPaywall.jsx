import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Check, ArrowRight, Lock, RefreshCw } from 'lucide-react';
import apiClient from '../../api/apiClient';
import { useAuth } from '../../context/AuthContext';
import { FitCoreLogoIcon } from '../layout/Sidebar';

export const SaaSPaywall = ({ gym }) => {
  const navigate = useNavigate();
  const { memberships = [], switchGym } = useAuth();

  // 1. Fetch available SaaS plans from MongoDB
  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['saasPlans'],
    queryFn: async () => {
      const res = await apiClient.get('/saas/plans');
      return res.data;
    },
  });

  const handleSubscribe = (planId) => {
    navigate(`/saas-checkout?planId=${planId}`);
  };

  return createPortal(
    <div
      className="fixed inset-0 w-screen h-screen z-[99999] flex justify-center p-4 sm:p-6 bg-black/90 backdrop-blur-md overflow-y-auto animate-fade-in select-none"
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100vw',
        height: '100vh',
        margin: 0,
        zIndex: 99999,
      }}
    >
      <div className="bg-[#171717] border border-neutral-800 text-white rounded-3xl max-w-4xl w-full p-6 sm:p-10 shadow-2xl relative my-auto">
        {memberships.length > 1 && (
          <div className="flex items-center justify-end gap-2 mb-4 flex-wrap">
            <span className="text-[11px] text-gray-400">Switch Branch:</span>
            {memberships
              .filter((m) => m.gym?._id && m.gym._id !== gym?._id)
              .map((m) => (
                <button
                  key={m.gym._id}
                  type="button"
                  onClick={() => switchGym(m.gym._id)}
                  className="px-3 py-1 rounded-full bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-xs font-semibold text-gray-200 transition"
                >
                  {m.gym.name}
                </button>
              ))}
          </div>
        )}
        {/* Header */}
        <div className="text-center max-w-xl mx-auto space-y-3 mb-8">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-red-500/15 border border-red-500/30 text-red-400 text-xs font-bold">
            <Lock className="w-3.5 h-3.5" />
            <span>FitCore Subscription Expired</span>
          </div>

          <div className="flex items-center justify-center gap-2 pt-1">
            <FitCoreLogoIcon className="w-8 h-8 text-[#FF7A00]" />
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Unlock Your FitCore Workspace
            </h1>
          </div>

          <p className="text-xs sm:text-sm text-gray-400 leading-relaxed">
            Your gym subscription for <span className="text-white font-bold">{gym?.name || 'your gym'}</span> has ended. Renew your plan to regain full access to member management, payment records, and resume automated WhatsApp renewal alerts.
          </p>
        </div>

        {/* Dynamic Plans Grid from MongoDB */}
        {isLoading ? (
          <div className="py-16 text-center text-xs text-gray-400">
            <RefreshCw className="w-6 h-6 text-[#FF7A00] animate-spin mx-auto mb-2" />
            Loading subscription plans...
          </div>
        ) : (
          <div
            className={`grid gap-5 ${
              plans.length === 1
                ? 'grid-cols-1 max-w-sm mx-auto'
                : plans.length === 2
                ? 'grid-cols-1 md:grid-cols-2 max-w-2xl mx-auto'
                : 'grid-cols-1 md:grid-cols-3'
            }`}
          >
            {plans.map((p) => {
              const isPopular = p.badge?.toLowerCase().includes('popular') || p.badge?.toLowerCase().includes('best');
              const basePrice = Number(p.price ?? p.priceMonthly ?? 0);
              const hasOriginal = p.originalPrice && p.originalPrice > basePrice;
              const planDiscountPct = hasOriginal
                ? Math.round(((p.originalPrice - basePrice) / p.originalPrice) * 100)
                : 0;

              return (
                <div
                  key={p._id}
                  className={`rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 relative border ${
                    isPopular
                      ? 'bg-neutral-900 border-[#FF7A00] shadow-lg shadow-[#FF7A00]/10 ring-1 ring-[#FF7A00]'
                      : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  {p.badge && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 rounded-full bg-[#FF7A00] text-white text-[10px] font-extrabold tracking-wider uppercase shadow-sm">
                      {p.badge}
                    </div>
                  )}

                  <div className="space-y-4">
                    <div>
                      <h3 className="font-extrabold text-base text-white">{p.name}</h3>
                      <p className="text-xs text-gray-400 mt-1 min-h-[32px]">{p.description}</p>
                    </div>

                    <div className="pt-2 border-t border-neutral-800">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        {hasOriginal && (
                          <span className="text-base font-bold text-gray-500 line-through">
                            ₹{Number(p.originalPrice).toLocaleString('en-IN')}
                          </span>
                        )}
                        <span className="text-3xl font-extrabold text-white">
                          ₹{basePrice.toLocaleString('en-IN')}
                        </span>
                        <span className="text-xs text-gray-400">
                          / {p.duration || 1} {p.durationUnit || 'month(s)'}
                        </span>
                      </div>
                      {hasOriginal && (
                        <div className="mt-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                            {planDiscountPct}% OFF
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Features list */}
                    <div className="space-y-2 pt-3 text-xs text-gray-300">
                      {(p.features || [
                        'Unlimited Members',
                        'Automated WhatsApp Alerts',
                        'Payment Receipts & Dues',
                        'Real-time Analytics',
                      ]).slice(0, 4).map((f, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-[#FF7A00] shrink-0" />
                          <span className="text-[11px]">{f}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="pt-6">
                    <button
                      type="button"
                      onClick={() => handleSubscribe(p._id)}
                      className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all shadow-sm active:scale-[0.98] ${
                        isPopular
                          ? 'bg-[#FF7A00] text-white hover:bg-[#E66E00]'
                          : 'bg-white text-[#171717] hover:bg-gray-100'
                      }`}
                    >
                      <span>Proceed to Checkout</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer info */}
        <div className="text-center pt-8 text-[11px] text-gray-500">
          Instant activation via UPI, Debit/Credit Card, or NetBanking • Powered by Razorpay
        </div>
      </div>
    </div>,
    document.body
  );
};

export default SaaSPaywall;
