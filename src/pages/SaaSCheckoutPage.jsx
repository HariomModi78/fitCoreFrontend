import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  CreditCard,
  Lock,
  ShieldCheck,
  Tag,
  Sparkles,
  Building2,
  User,
  Mail,
  Phone,
  CheckCircle2,
  RefreshCw,
} from 'lucide-react';
import apiClient from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { launchRazorpayPayment } from '../utils/razorpay';
import { FitCoreLogoIcon } from '../components/layout/Sidebar';

export const SaaSCheckoutPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const { user, gym, updateGymData, setGym } = useAuth();

  const planId = searchParams.get('planId');

  // Auto-filled billing details
  const [billingName, setBillingName] = useState(user?.name || '');
  const [gymName, setGymName] = useState(gym?.name || '');
  const [billingEmail, setBillingEmail] = useState(gym?.email || user?.email || '');
  const [billingPhone, setBillingPhone] = useState(gym?.phone || user?.phone || '');

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [isValidatingCoupon, setIsValidatingCoupon] = useState(false);
  const [statusAnim, setStatusAnim] = useState(null); // { type: 'coupon' | 'payment_success' | 'payment_cancel', title, subtitle, pendingSuccessData? }

  // Payment & tracking state
  const [attemptId, setAttemptId] = useState(null);
  const trackedPlanRef = useRef(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [paymentSuccess, setPaymentSuccess] = useState(null);

  useEffect(() => {
    if (user?.name && !billingName) setBillingName(user.name);
    if (gym?.name && !gymName) setGymName(gym.name);
    if ((gym?.email || user?.email) && !billingEmail) setBillingEmail(gym?.email || user?.email);
    if ((gym?.phone || user?.phone) && !billingPhone) setBillingPhone(gym?.phone || user?.phone);
  }, [user, gym]);

  const { data: plans = [], isLoading: isLoadingPlans } = useQuery({
    queryKey: ['saasPlans'],
    queryFn: async () => {
      const res = await apiClient.get('/saas/plans');
      return res.data;
    },
  });

  const selectedPlan = plans.find((p) => p._id === planId) || plans[0] || null;

  // Track checkout attempt once selectedPlan is ready
  useEffect(() => {
    if (!selectedPlan?._id || trackedPlanRef.current === selectedPlan._id) return;
    trackedPlanRef.current = selectedPlan._id;

    apiClient
      .post('/saas/checkout-attempt', { planId: selectedPlan._id })
      .then((res) => {
        if (res.data?.attemptId) {
          setAttemptId(res.data.attemptId);
        }
      })
      .catch(() => {});
  }, [selectedPlan?._id]);

  const basePrice = Number(selectedPlan?.price ?? selectedPlan?.priceMonthly ?? 0);
  const hasOriginal =
    selectedPlan?.originalPrice && Number(selectedPlan.originalPrice) > basePrice;
  const planDiscountPct = hasOriginal
    ? Math.round(((selectedPlan.originalPrice - basePrice) / selectedPlan.originalPrice) * 100)
    : 0;

  let couponDiscount = 0;
  if (appliedCoupon && selectedPlan) {
    if (appliedCoupon.discountType === 'percentage') {
      couponDiscount = Math.round((basePrice * appliedCoupon.discountValue) / 100);
      if (appliedCoupon.maxDiscountAmount) {
        couponDiscount = Math.min(couponDiscount, appliedCoupon.maxDiscountAmount);
      }
    } else {
      couponDiscount = Math.round(appliedCoupon.discountValue);
    }
    couponDiscount = Math.max(0, Math.min(couponDiscount, basePrice));
  }

  const finalPayable = Math.max(0, basePrice - couponDiscount);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!selectedPlan || !couponInput.trim()) return;
    setCouponError('');
    setIsValidatingCoupon(true);
    try {
      const res = await apiClient.post('/saas/validate-coupon', {
        code: couponInput.trim(),
        planId: selectedPlan._id,
        attemptId: attemptId || undefined,
      });
      setAppliedCoupon(res.data);
      setStatusAnim({
        type: 'coupon',
        title: 'Coupon Applied!',
        subtitle: (
          <>
            Code{' '}
            <span className="font-mono font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
              {res.data.code}
            </span>{' '}
            saved you{' '}
            <span className="font-extrabold text-emerald-600">
              ₹{Number(res.data.discountAmount || 0).toLocaleString('en-IN')}
            </span>
          </>
        ),
      });
      setTimeout(() => {
        setStatusAnim((prev) => (prev?.type === 'coupon' ? null : prev));
      }, 1900);
    } catch (err) {
      setCouponError(err.response?.data?.message || err.message || 'Invalid coupon code');
    } finally {
      setIsValidatingCoupon(false);
    }
  };

  const handleContinueToPay = async () => {
    if (!selectedPlan) return;
    setErrorMsg('');
    setIsProcessing(true);

    await launchRazorpayPayment({
      planId: selectedPlan._id,
      couponCode: appliedCoupon?.code || null,
      attemptId: attemptId || null,
      onDismiss: () => {
        setIsProcessing(false);
        setStatusAnim({
          type: 'payment_cancel',
          title: 'Payment Cancelled',
          subtitle: 'No amount was deducted. You can retry anytime.',
        });
        setTimeout(() => {
          setStatusAnim((prev) => (prev?.type === 'payment_cancel' ? null : prev));
        }, 2100);
      },
      onSuccess: (resData) => {
        setIsProcessing(false);
        const updatedGym = resData?.gym;
        if (updatedGym) {
          if (updateGymData) updateGymData(updatedGym);
          if (setGym) setGym(updatedGym);
          localStorage.setItem('fitcore_gym', JSON.stringify(updatedGym));
        }
        queryClient.invalidateQueries({ queryKey: ['saasStatus'] });
        queryClient.invalidateQueries({ queryKey: ['gymProfile'] });
        queryClient.invalidateQueries({ queryKey: ['notifications'] });
        queryClient.invalidateQueries({ queryKey: ['dashboardSummary'] });
        setStatusAnim({
          type: 'payment_success',
          title: 'Payment Successful!',
          subtitle: `₹${finalPayable.toLocaleString('en-IN')} paid • Activating ${selectedPlan.name}...`,
          pendingSuccessData: resData,
        });
        setTimeout(() => {
          setStatusAnim(null);
          setPaymentSuccess(resData);
        }, 1900);
      },
      onError: (err) => {
        setIsProcessing(false);
        const msg = typeof err === 'string' ? err : err?.message || 'Payment failed';
        setErrorMsg(msg);
        setStatusAnim({
          type: 'payment_cancel',
          title: 'Payment Failed',
          subtitle: msg,
        });
        setTimeout(() => {
          setStatusAnim((prev) => (prev?.type === 'payment_cancel' ? null : prev));
        }, 2200);
      },
    });
  };

  if (paymentSuccess) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex items-center justify-center p-4">
        <div className="bg-white border border-gray-200 rounded-3xl max-w-md w-full p-8 text-center shadow-xl space-y-5">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#171717]">Subscription Activated!</h1>
            <p className="text-xs text-gray-500 mt-1">
              Your FitCore license for <strong className="text-gray-800">{gymName || gym?.name}</strong> is now active.
            </p>
          </div>
          <div className="bg-gray-50 rounded-2xl p-4 text-left text-xs space-y-2 border border-gray-100">
            <div className="flex justify-between">
              <span className="text-gray-500">Plan</span>
              <span className="font-bold text-gray-900">{selectedPlan?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Amount Paid</span>
              <span className="font-bold text-emerald-600">₹{finalPayable.toLocaleString('en-IN')}</span>
            </div>
            {appliedCoupon && (
              <div className="flex justify-between">
                <span className="text-gray-500">Coupon Applied</span>
                <span className="font-mono font-bold text-[#FF7A00]">{appliedCoupon.code}</span>
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate('/dashboard', { replace: true })}
            className="w-full py-3 px-4 rounded-xl bg-[#171717] hover:bg-[#FF7A00] text-white font-bold text-xs transition-colors"
          >
            Go to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#171717]">
      {/* Centered Success / Cancel Animation Overlay */}
      {statusAnim && (
        <div
          onClick={() => {
            if (statusAnim.pendingSuccessData) {
              setPaymentSuccess(statusAnim.pendingSuccessData);
            }
            setStatusAnim(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
        >
          <style>{`
            @keyframes statusCardPop {
              0% { opacity: 0; transform: scale(0.85) translateY(8px); }
              100% { opacity: 1; transform: scale(1) translateY(0); }
            }
            @keyframes statusCircleStroke {
              0% { stroke-dashoffset: 166; }
              100% { stroke-dashoffset: 0; }
            }
            @keyframes statusCircleFill {
              0% { transform: scale(0.8); opacity: 0; }
              100% { transform: scale(1); opacity: 1; }
            }
            @keyframes statusCheckDraw {
              0% { stroke-dashoffset: 48; }
              100% { stroke-dashoffset: 0; }
            }
            @keyframes statusCrossDraw {
              0% { stroke-dashoffset: 28; }
              100% { stroke-dashoffset: 0; }
            }
            .status-anim-card {
              animation: statusCardPop 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
            }
            .status-circle-bg {
              transform-origin: center;
              animation: statusCircleFill 0.35s ease-out forwards;
            }
            .status-circle-ring {
              stroke-dasharray: 166;
              stroke-dashoffset: 166;
              animation: statusCircleStroke 0.45s cubic-bezier(0.65, 0, 0.45, 1) forwards;
            }
            .status-check-path {
              stroke-dasharray: 48;
              stroke-dashoffset: 48;
              animation: statusCheckDraw 0.35s cubic-bezier(0.65, 0, 0.45, 1) 0.4s forwards;
            }
            .status-cross-1 {
              stroke-dasharray: 28;
              stroke-dashoffset: 28;
              animation: statusCrossDraw 0.25s cubic-bezier(0.65, 0, 0.45, 1) 0.38s forwards;
            }
            .status-cross-2 {
              stroke-dasharray: 28;
              stroke-dashoffset: 28;
              animation: statusCrossDraw 0.25s cubic-bezier(0.65, 0, 0.45, 1) 0.55s forwards;
            }
          `}</style>
          <div
            onClick={(e) => e.stopPropagation()}
            className="status-anim-card bg-white rounded-3xl p-8 shadow-2xl border border-gray-100 text-center max-w-xs w-full space-y-4"
          >
            <div className="w-20 h-20 mx-auto relative flex items-center justify-center">
              {statusAnim.type === 'payment_cancel' ? (
                <svg className="w-20 h-20" viewBox="0 0 56 56">
                  <circle
                    className="status-circle-bg"
                    cx="28"
                    cy="28"
                    r="24"
                    fill="#EF4444"
                  />
                  <circle
                    className="status-circle-ring"
                    cx="28"
                    cy="28"
                    r="26"
                    fill="none"
                    stroke="#DC2626"
                    strokeWidth="2.5"
                  />
                  <path
                    className="status-cross-1"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    d="M19 19l18 18"
                  />
                  <path
                    className="status-cross-2"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    d="M37 19l-18 18"
                  />
                </svg>
              ) : (
                <svg className="w-20 h-20" viewBox="0 0 56 56">
                  <circle
                    className="status-circle-bg"
                    cx="28"
                    cy="28"
                    r="24"
                    fill="#10B981"
                  />
                  <circle
                    className="status-circle-ring"
                    cx="28"
                    cy="28"
                    r="26"
                    fill="none"
                    stroke="#059669"
                    strokeWidth="2.5"
                  />
                  <path
                    className="status-check-path"
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M17 28.5l7.5 7.5 14.5-15"
                  />
                </svg>
              )}
            </div>

            <div className="space-y-1">
              <h3 className="text-lg font-extrabold text-gray-900">{statusAnim.title}</h3>
              <p className="text-xs text-gray-500">{statusAnim.subtitle}</p>
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="p-2 rounded-xl hover:bg-gray-100 text-gray-600 transition"
              title="Go Back"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <FitCoreLogoIcon className="w-6 h-6 text-[#FF7A00]" />
              <span className="font-extrabold text-sm tracking-tight">
                Fit<span className="text-[#FF7A00]">Core</span> Checkout
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-500">
            <Lock className="w-3.5 h-3.5 text-emerald-600" />
            <span>256-bit Secure Razorpay Checkout</span>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-8">
        {isLoadingPlans ? (
          <div className="py-20 text-center text-xs text-gray-500">
            <RefreshCw className="w-6 h-6 text-[#FF7A00] animate-spin mx-auto mb-2" />
            Loading checkout details...
          </div>
        ) : !selectedPlan ? (
          <div className="bg-white rounded-3xl p-8 border border-gray-200 text-center space-y-3">
            <p className="text-sm font-bold text-gray-900">No subscription plan found</p>
            <button
              type="button"
              onClick={() => navigate('/settings?tab=saas')}
              className="px-4 py-2 rounded-xl bg-[#171717] text-white text-xs font-bold"
            >
              Back to Plans
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Column: Auto-filled Billing Details + Coupon */}
            <div className="lg:col-span-7 space-y-5">
              {/* Account & Billing Details */}
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-extrabold text-gray-900">Billing & Gym Details</h2>
                    <p className="text-xs text-gray-500">
                      Auto-filled from your FitCore gym profile.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                    Auto-filled
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-gray-600 font-semibold mb-1">Gym Name</label>
                    <div className="relative">
                      <Building2 className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={gymName}
                        onChange={(e) => setGymName(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00] outline-none font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-600 font-semibold mb-1">Owner Name</label>
                    <div className="relative">
                      <User className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={billingName}
                        onChange={(e) => setBillingName(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00] outline-none font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-600 font-semibold mb-1">Email Address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        value={billingEmail}
                        onChange={(e) => setBillingEmail(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00] outline-none font-medium"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-600 font-semibold mb-1">Phone / WhatsApp</label>
                    <div className="relative">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={billingPhone}
                        onChange={(e) => setBillingPhone(e.target.value)}
                        className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00] outline-none font-medium"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Coupon Code Section */}
              <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-xs space-y-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-orange-50 text-[#FF7A00] flex items-center justify-center">
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-extrabold text-gray-900">Apply Coupon Code</h3>
                    <p className="text-[11px] text-gray-500">
                      Have a promo code? Enter it below to discount your order.
                    </p>
                  </div>
                </div>

                <form onSubmit={handleApplyCoupon} className="flex items-center gap-2 pt-1">
                  <input
                    type="text"
                    placeholder="Enter coupon code (e.g. WELCOME50)"
                    value={couponInput}
                    disabled={!!appliedCoupon}
                    onChange={(e) => {
                      setCouponInput(e.target.value.toUpperCase());
                      if (couponError) setCouponError('');
                    }}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00] outline-none text-xs font-mono uppercase disabled:opacity-60"
                  />
                  {appliedCoupon ? (
                    <button
                      type="button"
                      onClick={() => {
                        setAppliedCoupon(null);
                        setCouponInput('');
                        setCouponError('');
                      }}
                      className="px-4 py-2.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-bold transition"
                    >
                      Remove
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isValidatingCoupon || !couponInput.trim()}
                      className="px-5 py-2.5 rounded-xl bg-[#171717] hover:bg-[#FF7A00] text-white text-xs font-bold transition disabled:opacity-50"
                    >
                      {isValidatingCoupon ? 'Applying...' : 'Apply'}
                    </button>
                  )}
                </form>

                {couponError && (
                  <p className="text-xs text-red-600 font-semibold">{couponError}</p>
                )}

                {appliedCoupon && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-semibold flex items-center justify-between">
                    <span>
                      ✓ Coupon <span className="font-mono font-bold">{appliedCoupon.code}</span> applied!
                      {appliedCoupon.maxDiscountAmount ? (
                        <span className="text-[11px] font-normal text-emerald-600 ml-1">
                          (Max discount ₹{Number(appliedCoupon.maxDiscountAmount).toLocaleString('en-IN')})
                        </span>
                      ) : null}
                    </span>
                    <span className="font-bold">-₹{couponDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>
            </div>

            {/* Right Column: Order Summary & Pay Button */}
            <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-gray-200 shadow-sm space-y-5 sticky top-24">
              <div className="flex items-start justify-between gap-2 pb-4 border-b border-gray-100">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#FF7A00]">
                    Selected Plan
                  </span>
                  <h3 className="text-lg font-extrabold text-gray-900 mt-0.5">
                    {selectedPlan.name}
                  </h3>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Duration: {selectedPlan.duration} {selectedPlan.durationUnit || 'months'}
                  </p>
                </div>
                {selectedPlan.badge && (
                  <span className="px-2.5 py-1 rounded-full bg-orange-50 text-[#FF7A00] border border-orange-200 text-[10px] font-extrabold uppercase">
                    {selectedPlan.badge}
                  </span>
                )}
              </div>

              {/* Included Features */}
              <div className="space-y-2 text-xs text-gray-600">
                {(selectedPlan.features || [
                  'Unlimited Gym Members',
                  'Automated WhatsApp Alerts',
                  'Payment Receipts & Dues',
                ])
                  .slice(0, 4)
                  .map((f, i) => (
                    <div key={i} className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#FF7A00] shrink-0" />
                      <span>{f}</span>
                    </div>
                  ))}
              </div>

              {/* Price Breakdown */}
              <div className="pt-4 border-t border-gray-100 space-y-2.5 text-xs">
                {hasOriginal && (
                  <div className="flex items-center justify-between text-gray-500">
                    <span>Real Plan Value</span>
                    <span className="line-through">
                      ₹{Number(selectedPlan.originalPrice).toLocaleString('en-IN')}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between text-gray-700 font-medium">
                  <span className="flex items-center gap-1.5">
                    Plan Price
                    {hasOriginal && (
                      <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                        {planDiscountPct}% OFF
                      </span>
                    )}
                  </span>
                  <span className="font-bold text-gray-900">
                    ₹{basePrice.toLocaleString('en-IN')}
                  </span>
                </div>

                {couponDiscount > 0 && (
                  <div className="flex items-center justify-between text-emerald-600 font-semibold">
                    <span>Coupon Discount ({appliedCoupon.code})</span>
                    <span>-₹{couponDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-gray-200 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-gray-900">Total Payable</span>
                  <span className="text-2xl font-black text-gray-900">
                    ₹{finalPayable.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold">
                  {errorMsg}
                </div>
              )}

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleContinueToPay}
                className="w-full py-3.5 px-4 rounded-xl bg-[#FF7A00] hover:bg-[#E66E00] text-white font-extrabold text-xs flex items-center justify-center gap-2 shadow-lg shadow-[#FF7A00]/20 transition-all active:scale-[0.98] disabled:opacity-60"
              >
                <CreditCard className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? 'Opening Razorpay...'
                    : finalPayable === 0
                    ? 'Activate Free with Coupon'
                    : `Continue to Pay ₹${finalPayable.toLocaleString('en-IN')} with Razorpay`}
                </span>
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-gray-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Instant activation • UPI, Cards, NetBanking supported</span>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default SaaSCheckoutPage;
