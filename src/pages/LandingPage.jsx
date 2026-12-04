import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiClient from '../api/apiClient';
import {
  Dumbbell,
  Users,
  CreditCard,
  Layers,
  BarChart3,
  ShieldCheck,
  Bell,
  ArrowRight,
  CheckCircle2,
  TrendingUp,
  Clock,
  Sparkles,
  ChevronRight,
  IndianRupee,
  Menu,
  X,
  Zap,
} from 'lucide-react';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Card from '../components/ui/Card';
import { useAuth } from '../context/AuthContext';

export const LandingPage = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [billingPeriod, setBillingPeriod] = useState('monthly');

  const dashboardPath = user?.isSuperAdmin ? '/superadmin/dashboard' : '/dashboard';
  const userInitials = (user?.name || user?.email || 'U')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  // Fetch SaaS subscription plans directly from DB
  const { data: saasPlans = [], isLoading: isLoadingPlans } = useQuery({
    queryKey: ['saasPlans'],
    queryFn: async () => {
      const res = await apiClient.get('/saas/plans');
      return res.data || [];
    },
    staleTime: 5 * 60 * 1000,
  });

  const features = [
    {
      icon: Users,
      title: 'Effortless Member Management',
      description:
        'Track every member with auto-generated gym codes (FG-0001), personal info, active subscriptions, and complete payment histories.',
    },
    {
      icon: Layers,
      title: 'Dynamic Membership Plans',
      description:
        'Create flexible monthly, quarterly, or custom plans. Pricing snapshots protect historical records even if plan prices change later.',
    },
    {
      icon: CreditCard,
      title: 'Transparent Payment Tracking',
      description:
        'Record UPI, Cash, Card, and Bank payments. Support partial payments, track outstanding dues, and generate instant PDF receipts.',
    },
    {
      icon: Bell,
      title: 'Automated Expiry Alerts',
      description:
        'Never lose a renewal. Automated background reminders notify members and owners 7, 3, and 1 days before memberships expire.',
    },
    {
      icon: BarChart3,
      title: 'Real Cash Movement Reports',
      description:
        'Real-time cash flow calculated from verified collected payments minus logged gym expenses. No inflated vanity numbers.',
    },
    {
      icon: ShieldCheck,
      title: 'Multi-Tenant Security & RBAC',
      description:
        'Each gym operates in total data isolation. Invite trainers and staff with restricted permissions while keeping financials private.',
    },
  ];

  const formattedPlans = saasPlans.map((plan) => {
    const isPopular = Boolean(
      plan.badge &&
        (plan.badge.toLowerCase().includes('popular') ||
          plan.badge.toLowerCase().includes('best') ||
          plan.badge.toLowerCase().includes('growth'))
    );

    const isAnnual =
      plan.durationUnit === 'years' ||
      (plan.durationUnit === 'months' && plan.duration >= 12);

    let priceFormatted = '';
    let originalPriceFormatted = null;
    let discountPercent = 0;
    let periodFormatted = '';

    const hasOriginal = plan.originalPrice && Number(plan.originalPrice) > Number(plan.price || 0);

    if (billingPeriod === 'yearly') {
      if (isAnnual) {
        priceFormatted = `₹${Number(plan.price || 0).toLocaleString('en-IN')}`;
        if (hasOriginal) {
          originalPriceFormatted = `₹${Number(plan.originalPrice).toLocaleString('en-IN')}`;
          discountPercent = Math.round(((plan.originalPrice - plan.price) / plan.originalPrice) * 100);
        }
        periodFormatted = plan.durationUnit === 'years' && plan.duration > 1 ? `/ ${plan.duration} yrs` : '/ year';
      } else {
        // Annual billing discount (~17% savings = 10 months fee for 12 months)
        const annualPrice = Math.round((Number(plan.price) || 0) * 10);
        priceFormatted = `₹${annualPrice.toLocaleString('en-IN')}`;
        if (hasOriginal) {
          const annualOriginal = Math.round(Number(plan.originalPrice) * 10);
          originalPriceFormatted = `₹${annualOriginal.toLocaleString('en-IN')}`;
          discountPercent = Math.round(((annualOriginal - annualPrice) / annualOriginal) * 100);
        }
        periodFormatted = '/ year';
      }
    } else {
      priceFormatted = `₹${Number(plan.price || 0).toLocaleString('en-IN')}`;
      if (hasOriginal) {
        originalPriceFormatted = `₹${Number(plan.originalPrice).toLocaleString('en-IN')}`;
        discountPercent = Math.round(((plan.originalPrice - plan.price) / plan.originalPrice) * 100);
      }
      if (plan.durationUnit === 'months') {
        periodFormatted = plan.duration === 1 ? '/ month' : `/ ${plan.duration} months`;
      } else if (plan.durationUnit === 'years') {
        periodFormatted = plan.duration === 1 ? '/ year' : `/ ${plan.duration} years`;
      } else {
        periodFormatted = `/ ${plan.duration || 1} ${plan.durationUnit || 'months'}`;
      }
    }

    const defaultFeatures = [
      'Unlimited Gym Members',
      'Automated WhatsApp Expiry Alerts',
      'Payment Receipts & Dues Tracking',
      'Expense Tracking & Net Cash Flow',
      'Staff Roles & Permissions',
      'Dashboard & Real-time Analytics',
    ];

    const planFeatures =
      Array.isArray(plan.features) && plan.features.length > 0
        ? plan.features
        : defaultFeatures;

    return {
      _id: plan._id,
      name: plan.name,
      price: priceFormatted,
      originalPriceFormatted,
      discountPercent,
      period: periodFormatted,
      description: plan.description || 'Full-featured gym management platform with automated workflows.',
      badge: plan.badge,
      features: planFeatures,
      popular: isPopular,
    };
  });

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#171717] font-sans selection:bg-[#FF7A00] selection:text-white">
      {/* Top Announcement Bar */}
      <div className="bg-[#171717] text-white py-2 px-4 text-center text-xs font-medium border-b border-neutral-800">
        <span className="inline-flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#FF7A00] animate-pulse" />
          <span>FitCore 2.0 is live! Next-generation multi-tenant gym management.</span>
          <button
            onClick={() => navigate('/dashboard')}
            className="text-[#FF7A00] underline font-semibold ml-1 hover:text-[#E66E00]"
          >
            Explore Live Demo →
          </button>
        </span>
      </div>

      {/* Navigation Bar */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 py-4 flex items-center justify-between">
          {/* Logo */}
          <button
            type="button"
            onClick={() => navigate('/')}
            aria-label="FitCore Home"
            className="flex items-center gap-3 cursor-pointer text-left"
          >
            <div className="w-10 h-10 rounded-xl bg-[#171717] flex items-center justify-center text-[#FF7A00] shadow-sm">
              <Dumbbell className="w-5 h-5 text-[#FF7A00]" />
            </div>
            <div>
              <span className="text-xl font-extrabold tracking-tight text-[#171717]">
                Fit<span className="text-[#C25700]">Core</span>
              </span>
              <p className="text-[10px] text-gray-500 font-semibold tracking-wider uppercase -mt-1">
                Stronger Together
              </p>
            </div>
          </button>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-600">
            <a href="#features" className="hover:text-[#FF7A00] transition-colors">
              Features
            </a>
            <a href="#preview" className="hover:text-[#FF7A00] transition-colors">
              Product Preview
            </a>
            <a href="#pricing" className="hover:text-[#FF7A00] transition-colors">
              Pricing
            </a>
            <a href="#why-fitcore" className="hover:text-[#FF7A00] transition-colors">
              Why FitCore
            </a>
          </nav>

          {/* Actions (Tablet & Desktop) */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => navigate(dashboardPath)}
                title={`Go to Dashboard (${user?.name || 'Account'})`}
                aria-label="Go to Dashboard"
                className="w-10 h-10 rounded-full bg-gradient-to-br from-[#FF8A00] to-[#FF6A00] text-white font-bold text-xs flex items-center justify-center shadow-md shadow-[#FF7A00]/25 ring-2 ring-white hover:ring-[#FF7A00]/40 hover:scale-105 transition-all overflow-hidden"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name || 'Dashboard'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span>{userInitials}</span>
                )}
              </button>

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-gray-700 hover:bg-gray-100 transition-colors md:hidden"
                aria-label="Toggle menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          ) : (
            <>
              <div className="hidden sm:flex items-center gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => navigate('/login')}
                >
                  Sign In
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => navigate('/register')}
                >
                  Create Gym Account
                </Button>
              </div>

              {/* Mobile Menu Button */}
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="p-2 rounded-xl text-gray-700 hover:bg-gray-100 transition-colors md:hidden"
                aria-label="Toggle menu"
                aria-expanded={mobileMenuOpen}
              >
                {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </>
          )}
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-gray-100 bg-white px-6 py-5 space-y-4 shadow-lg">
            <nav className="space-y-3">
              <a
                href="#features"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold text-gray-700 hover:text-[#FF7A00] transition-colors"
              >
                Features
              </a>
              <a
                href="#preview"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold text-gray-700 hover:text-[#FF7A00] transition-colors"
              >
                Product Preview
              </a>
              <a
                href="#pricing"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold text-gray-700 hover:text-[#FF7A00] transition-colors"
              >
                Pricing
              </a>
              <a
                href="#why-fitcore"
                onClick={() => setMobileMenuOpen(false)}
                className="block text-sm font-semibold text-gray-700 hover:text-[#FF7A00] transition-colors"
              >
                Why FitCore
              </a>
            </nav>

            <div className="pt-4 border-t border-gray-100 flex flex-col gap-2.5">
              {isAuthenticated ? (
                <Button
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => {
                    setMobileMenuOpen(false);
                    navigate(dashboardPath);
                  }}
                  className="w-full justify-center text-sm font-bold shadow-md shadow-[#FF7A00]/20"
                >
                  Go to Dashboard
                </Button>
              ) : (
                <>
                  <Button
                    variant="primary"
                    size="md"
                    rightIcon={<ArrowRight className="w-4 h-4" />}
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/register');
                    }}
                    className="w-full justify-center text-sm font-bold shadow-md shadow-[#FF7A00]/20"
                  >
                    Create Gym Account
                  </Button>
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      navigate('/login');
                    }}
                    className="w-full justify-center text-sm font-semibold"
                  >
                    Sign In
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/dashboard');
                }}
                className="w-full justify-center text-xs text-gray-600 border-gray-200"
              >
                Explore Live Demo →
              </Button>
            </div>
          </div>
        )}
      </header>

      <main>
      {/* Hero Section */}
      <section className="relative overflow-hidden pt-12 sm:pt-20 pb-16 lg:pb-24">
        {/* Background Subtle Gradient Blobs */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[350px] bg-[#FF7A00]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-8 text-center relative z-10">
          {/* Chip */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-gray-200/90 shadow-subtle mb-6 text-xs font-semibold text-gray-800">
            <span className="w-2 h-2 rounded-full bg-[#FF7A00]" />
            <span>Built Specifically for Modern Gym Owners & Fitness Clubs</span>
            <Sparkles className="w-3.5 h-3.5 text-[#FF7A00]" />
          </div>

          {/* Main Title */}
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-[#171717] max-w-4xl mx-auto leading-[1.15]">
            Run Your Gym with Iron Discipline &{' '}
            <span className="text-[#FF7A00] underline decoration-[#FF7A00]/40 decoration-wavy">
              Zero Headache.
            </span>
          </h1>

          {/* Subtitle */}
          <p className="mt-5 text-sm sm:text-base lg:text-lg text-gray-600 max-w-2xl mx-auto leading-relaxed">
            The multi-tenant SaaS platform that streamlines member subscriptions,
            automates renewal reminders, tracks cash flow, and eliminates fee leakage.
          </p>

          {/* Primary Buttons */}
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Button
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/register')}
              className="w-full sm:w-auto shadow-highlight"
            >
              Start 7-Day Free Trial
            </Button>
            <Button
              variant="secondary"
              size="lg"
              leftIcon={<Dumbbell className="w-4 h-4 text-[#FF7A00]" />}
              onClick={() => navigate('/dashboard')}
              className="w-full sm:w-auto"
            >
              Launch Live App Demo
            </Button>
          </div>

          {/* Quick Trust Highlights */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-6 text-xs text-gray-500 font-medium">
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#FF7A00]" />
              No credit card required
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#FF7A00]" />
              Independent multi-tenant database isolation
            </span>
            <span className="flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-[#FF7A00]" />
              Ready in 2 minutes
            </span>
          </div>

          {/* App Dashboard Preview Mockup */}
          <div id="preview" className="mt-14 max-w-5xl mx-auto">
            <div className="rounded-3xl overflow-hidden shadow-2xl border border-neutral-800/80 bg-[#171717]">
              <img
                src="/images/dashboard-preview.jpg"
                alt="FitCore Desktop and Mobile Dashboard Preview"
                width="1200"
                height="750"
                fetchPriority="high"
                decoding="async"
                className="w-full h-auto block"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Key Numbers / Social Proof Bar */}
      <section className="bg-white border-y border-gray-100 py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-3xl sm:text-4xl font-extrabold text-[#171717]">99.9%</div>
            <p className="text-xs font-semibold text-gray-500 mt-1 uppercase tracking-wider">
              System Uptime
            </p>
          </div>
          <div>
            <div className="text-3xl sm:text-4xl font-extrabold text-[#FF7A00]">40%</div>
            <p className="text-xs font-semibold text-gray-500 mt-1 uppercase tracking-wider">
              Reduced Churn
            </p>
          </div>
          <div>
            <div className="text-3xl sm:text-4xl font-extrabold text-[#171717]">3x</div>
            <p className="text-xs font-semibold text-gray-500 mt-1 uppercase tracking-wider">
              Faster Renewals
            </p>
          </div>
          <div>
            <div className="text-3xl sm:text-4xl font-extrabold text-[#FF7A00]">100%</div>
            <p className="text-xs font-semibold text-gray-500 mt-1 uppercase tracking-wider">
              Tenant Isolation
            </p>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-20 max-w-7xl mx-auto px-4 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold text-[#C25700] uppercase tracking-wider">
            Engineered for Performance
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#171717] mt-2 tracking-tight">
            Everything your gym needs. Nothing you don't.
          </h2>
          <p className="text-sm text-gray-600 mt-3">
            FitCore focuses on core business operations: member retention, revenue collection,
            and reliable accounting.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="bg-white rounded-2xl p-6 border border-gray-100 shadow-subtle hover:shadow-card hover:border-[#FF7A00]/30 transition-all duration-200 group flex flex-col justify-between"
              >
                <div>
                  <div className="w-12 h-12 rounded-2xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center mb-5 group-hover:bg-[#FF7A00] group-hover:text-white transition-colors">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-base font-bold text-[#171717] mb-2">{feat.title}</h3>
                  <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">
                    {feat.description}
                  </p>
                </div>

                <div className="mt-5 pt-4 border-t border-gray-50 flex items-center gap-1 text-xs font-semibold text-[#FF7A00]">
                  <span>Included in Core</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why FitCore / Operational Difference */}
      <section id="why-fitcore" className="bg-[#171717] text-white py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-8">
          <div className="space-y-6">
            <span className="text-xs font-bold text-[#FF7A00] uppercase tracking-wider">
              True Multi-Tenancy Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight leading-tight">
              Designed to protect your gym's data integrity and financial health.
            </h2>
            <p className="text-sm text-gray-400 leading-relaxed max-w-3xl">
              Generic spreadsheets and informal notebooks cause revenue leaks, forgotten expiries,
              and staff disputes. FitCore provides an ironclad system of record.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
              {[
                'Historical price snapshots guarantee past reports never change when plan fees are updated.',
                'Separation of subscription status and payment status prevents counting unpaid dues as income.',
                'Audit trails track who recorded every rupee, created each member, and issued each refund.',
                'Staff can register members and record dues without viewing your ownership and financial margins.',
              ].map((item, index) => (
                <div key={index} className="flex items-start gap-3 bg-neutral-900/60 p-4 rounded-2xl border border-neutral-800">
                  <CheckCircle2 className="w-5 h-5 text-[#FF7A00] shrink-0 mt-0.5" />
                  <span className="text-xs sm:text-sm text-gray-300">{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-4">
              <Button
                variant="primary"
                size="md"
                onClick={() => navigate('/dashboard')}
              >
                Explore FitCore Dashboard →
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-20 max-w-7xl mx-auto px-4 sm:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <span className="text-xs font-bold text-[#FF7A00] uppercase tracking-wider">
            Simple, Transparent Pricing
          </span>
          <h2 className="text-3xl sm:text-4xl font-extrabold text-[#171717] mt-2 tracking-tight">
            Choose the plan that fits your gym's scale.
          </h2>
          <p className="text-sm text-gray-600 mt-3">
            All plans include core membership management, receipt generation, and automated alerts.
          </p>

          {/* Monthly / Yearly Toggle */}
          <div className="mt-6 inline-flex items-center gap-2 p-1 rounded-full bg-gray-100 border border-gray-200">
            <button
              onClick={() => setBillingPeriod('monthly')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                billingPeriod === 'monthly'
                  ? 'bg-white text-[#171717] shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Monthly Billing
            </button>
            <button
              onClick={() => setBillingPeriod('yearly')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all ${
                billingPeriod === 'yearly'
                  ? 'bg-[#C25700] text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Yearly (Save 17%)
            </button>
          </div>
        </div>

        <div
          className={`grid gap-8 ${
            isLoadingPlans
              ? 'grid-cols-1 md:grid-cols-3'
              : formattedPlans.length === 1
              ? 'grid-cols-1 max-w-md mx-auto'
              : formattedPlans.length === 2
              ? 'grid-cols-1 md:grid-cols-2 max-w-4xl mx-auto'
              : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'
          }`}
        >
          {isLoadingPlans ? (
            Array.from({ length: 3 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-3xl p-7 border border-gray-100 bg-white shadow-subtle animate-pulse space-y-6"
              >
                <div className="flex justify-between items-center">
                  <div className="h-6 w-32 bg-gray-200 rounded-lg" />
                  <div className="h-5 w-16 bg-gray-100 rounded-full" />
                </div>
                <div className="h-4 w-48 bg-gray-100 rounded" />
                <div className="h-10 w-28 bg-gray-200 rounded-lg" />
                <div className="space-y-3 pt-4 border-t border-gray-100">
                  <div className="h-3 w-36 bg-gray-100 rounded" />
                  <div className="h-4 w-full bg-gray-100 rounded" />
                  <div className="h-4 w-5/6 bg-gray-100 rounded" />
                  <div className="h-4 w-4/6 bg-gray-100 rounded" />
                </div>
                <div className="h-11 w-full bg-gray-200 rounded-xl" />
              </div>
            ))
          ) : formattedPlans.length === 0 ? (
            <div className="col-span-full bg-white rounded-3xl border border-gray-100 p-12 text-center shadow-subtle max-w-lg mx-auto">
              <Layers className="w-10 h-10 text-gray-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-[#171717]">No Subscription Plans Available</h3>
              <p className="text-xs text-gray-500 mt-1">
                Plans configured in the database will appear here automatically.
              </p>
            </div>
          ) : (
            formattedPlans.map((plan, idx) => (
              <div
                key={plan._id || idx}
                className={`rounded-3xl p-7 border flex flex-col justify-between transition-all duration-200 ${
                  plan.popular
                    ? 'bg-white border-[#FF7A00] shadow-card ring-2 ring-[#FF7A00]/20 relative'
                    : 'bg-white border-gray-100 shadow-subtle hover:border-gray-200'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-[#C25700] text-white text-[11px] font-bold uppercase tracking-wider shadow-sm">
                    {plan.badge || 'Most Popular'}
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="text-lg font-bold text-[#171717]">{plan.name}</h3>
                    {!plan.popular && plan.badge && (
                      <span className="text-[11px] font-semibold text-gray-500 bg-gray-100 px-2.5 py-0.5 rounded-full">
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mb-6 min-h-[32px]">{plan.description}</p>

                  <div className="flex items-baseline gap-2 flex-wrap mb-6">
                    {plan.originalPriceFormatted && (
                      <span className="text-lg font-bold text-gray-400 line-through">
                        {plan.originalPriceFormatted}
                      </span>
                    )}
                    <span className="text-3xl sm:text-4xl font-extrabold text-[#171717]">
                      {plan.price}
                    </span>
                    <span className="text-xs text-gray-500 font-medium">{plan.period}</span>
                    {plan.discountPercent > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                        {plan.discountPercent}% OFF
                      </span>
                    )}
                  </div>

                  <div className="space-y-3 pt-4 border-t border-gray-100 mb-8">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-gray-500">
                      What's included:
                    </p>
                    {plan.features.map((feature, fIdx) => (
                      <div key={fIdx} className="flex items-center gap-2.5 text-xs text-gray-700">
                        <CheckCircle2 className="w-4 h-4 text-[#FF7A00] shrink-0" />
                        <span>{feature}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <Button
                  variant={plan.popular ? 'primary' : 'secondary'}
                  size="md"
                  onClick={() => navigate('/register')}
                  className="w-full"
                >
                  Get Started with {plan.name}
                </Button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* CTA Banner */}
      <section className="bg-gradient-to-r from-[#171717] via-neutral-900 to-[#171717] text-white py-16 border-t border-neutral-800">
        <div className="max-w-5xl mx-auto px-4 sm:px-8 text-center space-y-6">
          <div className="w-14 h-14 rounded-2xl bg-[#FF7A00]/20 text-[#FF7A00] mx-auto flex items-center justify-center">
            <Dumbbell className="w-8 h-8 text-[#FF7A00]" />
          </div>
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            Ready to elevate your gym to SaaS standards?
          </h2>
          <p className="text-sm text-gray-400 max-w-xl mx-auto">
            Join the new era of gym operations. Simplify onboarding, retain paying members, and
            unlock clear financial growth today.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Button
              variant="primary"
              size="lg"
              rightIcon={<ArrowRight className="w-4 h-4" />}
              onClick={() => navigate('/register')}
            >
              Start Free Trial Now
            </Button>
            <Button
              variant="dark"
              size="lg"
              onClick={() => navigate('/members')}
              className="border border-neutral-700"
            >
              View Members Module
            </Button>
          </div>
        </div>
      </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-100 py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-xl bg-[#171717] flex items-center justify-center text-[#FF7A00]">
              <Dumbbell className="w-4 h-4" />
            </div>
            <div>
              <span className="font-extrabold text-sm text-[#171717]">FitCore</span>
              <span className="text-[11px] text-gray-500 ml-2">© 2026 FitCore SaaS Platform</span>
            </div>
          </div>

          <div className="flex items-center gap-6 text-xs font-medium text-gray-500">
            <button onClick={() => navigate('/dashboard')} className="hover:text-[#FF7A00]">
              Dashboard
            </button>
            <button onClick={() => navigate('/members')} className="hover:text-[#FF7A00]">
              Members
            </button>
            <button onClick={() => navigate('/membership-plans')} className="hover:text-[#FF7A00]">
              Plans
            </button>
            <button onClick={() => navigate('/payments')} className="hover:text-[#FF7A00]">
              Payments
            </button>
            <button onClick={() => navigate('/settings')} className="hover:text-[#FF7A00]">
              Settings
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
