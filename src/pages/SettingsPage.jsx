import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Settings,
  Building,
  Sliders,
  Bell,
  Check,
  MessageSquare,
  Sparkles,
  Smartphone,
  Info,
  Calendar,
  Send,
  RefreshCw,
  X,
  AlertTriangle,
  RotateCcw,
  Plus,
  ShieldPlus,
  Lock,
  CreditCard,
  Phone,
  KeyRound,
  ShieldCheck,
} from 'lucide-react';
import Button from '../components/ui/Button';
import apiClient from '../api/apiClient';
import { useAuth } from '../context/AuthContext';
import { launchRazorpayPayment } from '../utils/razorpay';
import SuperadminPlanModal from '../components/modals/SuperadminPlanModal';
import Modal from '../components/ui/Modal';

const ALLOWED_VARIABLES = [
  '{memberName}',
  '{planName}',
  '{daysLeft}',
  '{expiryDate}',
  '{gymName}',
  '{gymPhone}',
];

const DEFAULT_TEMPLATE_BEFORE =
  'Hi {memberName}, this is a gentle reminder from {gymName}. Your {planName} membership is expiring in {daysLeft} day(s) on {expiryDate}. Renew now to keep your workout streak uninterrupted! Contact: {gymPhone}. FitCore - Stronger Together.';

const DEFAULT_TEMPLATE_ON_EXPIRY =
  'Hi {memberName}, your {planName} membership at {gymName} expires TODAY ({expiryDate}). Please renew today at the gym desk or online to avoid interruption. Contact: {gymPhone}. FitCore - Stronger Together.';

export const checkTemplateErrors = (text) => {
  if (!text || typeof text !== 'string') return null;
  const openCount = (text.match(/\{/g) || []).length;
  const closeCount = (text.match(/\}/g) || []).length;
  if (openCount !== closeCount) {
    return 'Mismatched or unclosed curly brace "{" detected. System variables must be properly enclosed like {memberName}.';
  }
  const regex = /\{([^}]+)\}/g;
  let match;
  const invalid = [];
  while ((match = regex.exec(text)) !== null) {
    const fullTag = `{${match[1].trim()}}`;
    if (!ALLOWED_VARIABLES.includes(fullTag)) {
      invalid.push(fullTag);
    }
  }
  if (invalid.length > 0) {
    return `Invalid variable(s): ${invalid.join(', ')}. Renaming or modifying variable names is not permitted. Only use allowed placeholders.`;
  }
  return null;
};

export const SettingsPage = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user, gym, setGym, updateGymData, refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const [activeTab, setActiveTab] = useState(
    tabParam && ['profile', 'reminders', 'saas'].includes(tabParam) ? tabParam : 'profile'
  );

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab && ['profile', 'reminders', 'saas'].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);
  const [successMessage, setSuccessMessage] = useState('');
  const [scanResult, setScanResult] = useState(null);
  const [isSuperPlanModalOpen, setIsSuperPlanModalOpen] = useState(false);
  const [isPurchasing, setIsPurchasing] = useState(false);
  const [saasMessage, setSaasMessage] = useState('');
  const [subscriptionSuccess, setSubscriptionSuccess] = useState(null);

  // WhatsApp Mobile Verification modal state
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [verifyPhone, setVerifyPhone] = useState('');
  const [verifyOtp, setVerifyOtp] = useState('');
  const [isSendingVerifyOtp, setIsSendingVerifyOtp] = useState(false);
  const [isConfirmingVerifyOtp, setIsConfirmingVerifyOtp] = useState(false);
  const [verifyOtpSent, setVerifyOtpSent] = useState(false);
  const [verifyCountdown, setVerifyCountdown] = useState(0);
  const [verifyError, setVerifyError] = useState('');
  const [verifySuccess, setVerifySuccess] = useState('');

  useEffect(() => {
    let timer;
    if (verifyCountdown > 0) {
      timer = setTimeout(() => setVerifyCountdown(verifyCountdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [verifyCountdown]);

  const handleOpenVerifyModal = () => {
    setVerifyPhone(user?.phone || profileData.phone || '');
    setVerifyOtp('');
    setVerifyOtpSent(false);
    setVerifyError('');
    setVerifySuccess('');
    setIsVerifyModalOpen(true);
  };

  const handleSendVerifyOtp = async () => {
    setVerifyError('');
    const targetPhone = verifyPhone || user?.phone || profileData.phone;
    if (!targetPhone || targetPhone.replace(/\D/g, '').length < 10) {
      setVerifyError('Please enter a valid 10-digit mobile number');
      return;
    }

    try {
      setIsSendingVerifyOtp(true);
      const res = await apiClient.post('/auth/send-whatsapp-otp', {
        phone: targetPhone,
        purpose: 'phone_verification',
      });
      if (res.success) {
        setVerifyOtpSent(true);
        setVerifyCountdown(60);
      }
    } catch (err) {
      setVerifyError(err.message || 'Failed to send WhatsApp OTP.');
    } finally {
      setIsSendingVerifyOtp(false);
    }
  };

  const handleConfirmVerifyOtp = async () => {
    setVerifyError('');
    if (!verifyOtp.trim() || verifyOtp.trim().length !== 6) {
      setVerifyError('Please enter the 6-digit OTP code');
      return;
    }

    try {
      setIsConfirmingVerifyOtp(true);
      const res = await apiClient.post('/auth/verify-whatsapp-otp', {
        phone: verifyPhone || user?.phone || profileData.phone,
        otp: verifyOtp.trim(),
        purpose: 'phone_verification',
      });
      if (res.success) {
        setVerifySuccess('Mobile number verified successfully via WhatsApp!');
        if (refreshUser) {
          await refreshUser();
        }
        queryClient.invalidateQueries({ queryKey: ['gymProfile'] });
        setTimeout(() => {
          setIsVerifyModalOpen(false);
          setSuccessMessage('Mobile number verified successfully via WhatsApp!');
          setTimeout(() => setSuccessMessage(''), 3500);
        }, 1200);
      }
    } catch (err) {
      setVerifyError(err.message || 'Invalid or expired OTP code');
    } finally {
      setIsConfirmingVerifyOtp(false);
    }
  };

  // Fetch SaaS subscription status & plans (plans loaded when FitCore SaaS Plan tab is active)
  const { data: saasStatus } = useQuery({
    queryKey: ['saasStatus'],
    queryFn: async () => {
      const res = await apiClient.get('/saas/status');
      return res.data;
    },
    staleTime: 2 * 60 * 1000,
  });

  const { data: saasPlans = [] } = useQuery({
    queryKey: ['saasPlans'],
    queryFn: async () => {
      const res = await apiClient.get('/saas/plans');
      return res.data;
    },
    enabled: activeTab === 'saas',
    staleTime: 5 * 60 * 1000,
  });

  // Profile form state
  const [profileData, setProfileData] = useState({
    name: '',
    phone: '',
    email: '',
    currencySymbol: '₹',
    currencyCode: 'INR',
    street: '',
    city: '',
    state: '',
  });

  // Reminders & WhatsApp state
  const [reminderDays, setReminderDays] = useState([5, 0]);
  const [customDayInput, setCustomDayInput] = useState('');
  const [whatsappEnabled, setWhatsappEnabled] = useState(true);
  const [selectedPreviewDay, setSelectedPreviewDay] = useState(5);

  useEffect(() => {
    if (reminderDays.length > 0 && !reminderDays.includes(selectedPreviewDay)) {
      setSelectedPreviewDay(reminderDays[0]);
    }
  }, [reminderDays, selectedPreviewDay]);

  // Fetch real gym profile
  const { data: gymProfile, isLoading } = useQuery({
    queryKey: ['gymProfile'],
    queryFn: async () => {
      const res = await apiClient.get('/gyms/profile');
      return res.data;
    },
  });

  useEffect(() => {
    if (gymProfile) {
      setProfileData({
        name: gymProfile.name || '',
        phone: (gymProfile.phone && gymProfile.phone !== '0000000000' ? gymProfile.phone : user?.phone) || '',
        email: gymProfile.email || user?.email || '',
        currencySymbol: gymProfile.currency?.symbol || '₹',
        currencyCode: gymProfile.currency?.code || 'INR',
        street: gymProfile.address?.street || '',
        city: gymProfile.address?.city || '',
        state: gymProfile.address?.state || '',
      });

      if (gymProfile.settings?.expiryReminderDays) {
        setReminderDays(gymProfile.settings.expiryReminderDays);
      }
      if (gymProfile.settings?.whatsappSettings) {
        setWhatsappEnabled(gymProfile.settings.whatsappSettings.enabled !== false);
      }
    }
  }, [gymProfile]);

  const updateProfileMutation = useMutation({
    mutationFn: async (updatedData) => {
      const res = await apiClient.patch('/gyms/profile', updatedData);
      return res.data;
    },
    onSuccess: (updatedGym) => {
      setGym(updatedGym);
      localStorage.setItem('fitcore_gym', JSON.stringify(updatedGym));
      queryClient.setQueryData(['gymProfile'], updatedGym);
      setSuccessMessage('Gym settings saved successfully!');
      setTimeout(() => setSuccessMessage(''), 3500);
    },
  });

  const triggerScanMutation = useMutation({
    mutationFn: async () => {
      const res = await apiClient.post('/notifications/trigger-reminders');
      return res.data;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      setScanResult(data);
      setTimeout(() => setScanResult(null), 5000);
    },
  });

  const handleProfileSubmit = (e) => {
    e.preventDefault();
    updateProfileMutation.mutate({
      name: profileData.name,
      phone: profileData.phone,
      email: profileData.email,
      currency: {
        symbol: profileData.currencySymbol,
        code: profileData.currencyCode,
      },
      address: {
        street: profileData.street,
        city: profileData.city,
        state: profileData.state,
      },
    });
  };

  const handleRemindersSubmit = (e) => {
    e.preventDefault();
    updateProfileMutation.mutate({
      settings: {
        expiryReminderDays: reminderDays,
        whatsappSettings: {
          enabled: whatsappEnabled,
        },
      },
    });
  };

  const toggleReminderDay = (day) => {
    if (reminderDays.includes(day)) {
      setReminderDays(reminderDays.filter((d) => d !== day));
    } else {
      setReminderDays([...reminderDays, day].sort((a, b) => b - a));
    }
  };

  const removeReminderDay = (dayToRemove) => {
    setReminderDays(reminderDays.filter((d) => d !== dayToRemove));
  };

  const addCustomDay = () => {
    const parsed = parseInt(customDayInput, 10);
    if (!isNaN(parsed) && parsed >= 0 && !reminderDays.includes(parsed)) {
      setReminderDays([...reminderDays, parsed].sort((a, b) => b - a));
      setCustomDayInput('');
    }
  };

  // Generate dynamic sample text for WhatsApp preview
  const generatePreviewText = () => {
    const isExpiry = selectedPreviewDay === 0;
    const template = isExpiry ? DEFAULT_TEMPLATE_ON_EXPIRY : DEFAULT_TEMPLATE_BEFORE;

    // Member's subscription has a fixed expiry date that doesn't change regardless of reminder day
    const fixedSampleExpiryDate = new Date();
    fixedSampleExpiryDate.setDate(fixedSampleExpiryDate.getDate() + 15);

    return template
      .replaceAll('{memberName}', 'Rahul Sharma')
      .replaceAll('{planName}', 'Quarterly Pro Plan')
      .replaceAll('{daysLeft}', String(selectedPreviewDay ?? 0))
      .replaceAll(
        '{expiryDate}',
        fixedSampleExpiryDate.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        })
      )
      .replaceAll('{gymName}', profileData.name || 'FitCore Gym')
      .replaceAll('{gymPhone}', profileData.phone || '+91 9876543210');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#171717]">Gym Settings & Reminders</h1>
        <p className="text-xs sm:text-sm text-gray-500 mt-1">
          Configure gym profile, automated expiry timing, and WhatsApp renewal notifications.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5 lg:gap-6 items-start">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap md:flex-col gap-2">
          {[
            { id: 'profile', name: 'Gym Profile', icon: Building },
            { id: 'reminders', name: 'Expiry Reminders & WhatsApp', icon: Bell },
            { id: 'saas', name: 'FitCore SaaS Plan', icon: Sliders },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2.5 sm:gap-3 px-3.5 sm:px-4 py-2.5 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap shrink-0 md:w-full text-left ${
                  activeTab === tab.id
                    ? 'bg-[#FF7A00] text-white shadow-sm'
                    : 'bg-white md:bg-transparent border border-gray-200 md:border-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.name}</span>
              </button>
            );
          })}
        </div>

        {/* Content Box */}
        <div className="md:col-span-3 bg-white rounded-2xl border border-gray-100 p-4 sm:p-6 shadow-subtle space-y-6 min-w-0">
          {successMessage && (
            <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-2">
              <Check className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {scanResult && (
            <div className="p-3.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-semibold flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start sm:items-center gap-2 min-w-0">
                <RefreshCw className="w-4 h-4 text-blue-600 shrink-0 mt-0.5 sm:mt-0" />
                <span className="break-words">
                  Scan Completed: Checked {scanResult.checked} active subscriptions. Generated {scanResult.created} new alert(s).
                </span>
              </div>
            </div>
          )}

          {/* TAB 1: Profile */}
          {activeTab === 'profile' && (
            <form onSubmit={handleProfileSubmit} className="space-y-6 text-xs">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-bold text-[#171717]">Gym Profile & Details</h3>
                  <p className="text-gray-500 text-[11px] mt-0.5">Basic brand contact details printed on receipts and member alerts.</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gym-name" className="block text-gray-700 font-semibold mb-1">Gym Name *</label>
                  <input
                    id="gym-name"
                    type="text"
                    required
                    value={profileData.name}
                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="gym-currency" className="block text-gray-700 font-semibold mb-1">Currency Symbol</label>
                  <input
                    id="gym-currency"
                    type="text"
                    value={profileData.currencySymbol}
                    onChange={(e) => setProfileData({ ...profileData, currencySymbol: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="gym-phone" className="text-gray-700 font-semibold">Phone Number (Gym Contact)</label>
                    {user?.phoneVerified ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <Check className="w-3 h-3 text-emerald-600" /> WhatsApp Verified
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={handleOpenVerifyModal}
                        className="text-[10px] font-bold text-[#128C7E] bg-[#25D366]/15 hover:bg-[#25D366]/25 px-2 py-0.5 rounded-full transition flex items-center gap-1"
                      >
                        <MessageSquare className="w-3 h-3 text-[#25D366]" /> Verify via WhatsApp OTP
                      </button>
                    )}
                  </div>
                  <input
                    id="gym-phone"
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                    placeholder="9876543210"
                  />
                </div>

                <div>
                  <label htmlFor="gym-email" className="block text-gray-700 font-semibold mb-1">Official Email</label>
                  <input
                    id="gym-email"
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="gym-street" className="block text-gray-700 font-semibold mb-1">Street Address</label>
                  <input
                    id="gym-street"
                    type="text"
                    value={profileData.street}
                    onChange={(e) => setProfileData({ ...profileData, street: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gym-city" className="block text-gray-700 font-semibold mb-1">City</label>
                  <input
                    id="gym-city"
                    type="text"
                    value={profileData.city}
                    onChange={(e) => setProfileData({ ...profileData, city: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="gym-state" className="block text-gray-700 font-semibold mb-1">State</label>
                  <input
                    id="gym-state"
                    type="text"
                    value={profileData.state}
                    onChange={(e) => setProfileData({ ...profileData, state: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex justify-end">
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  isLoading={updateProfileMutation.isPending}
                >
                  Save Profile Settings
                </Button>
              </div>
            </form>
          )}

          {/* TAB 2: Reminders & WhatsApp System */}
          {activeTab === 'reminders' && (
            <form onSubmit={handleRemindersSubmit} className="space-y-6 text-xs">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-gray-100">
                <div className="min-w-0">
                  <h3 className="text-sm sm:text-base font-bold text-[#171717] flex items-center gap-2">
                    <Smartphone className="w-5 h-5 text-[#25D366] shrink-0" />
                    <span>Automated Expiry Timing & WhatsApp Messages</span>
                  </h3>
                  <p className="text-gray-500 text-[11px] sm:text-xs mt-0.5">
                    Configure when the system notifies members before expiration (e.g. 5 days before and on expiry day).
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="w-full sm:w-auto justify-center shrink-0"
                  leftIcon={<RefreshCw className={`w-3.5 h-3.5 shrink-0 ${triggerScanMutation.isPending ? 'animate-spin' : ''}`} />}
                  onClick={() => triggerScanMutation.mutate()}
                  isLoading={triggerScanMutation.isPending}
                >
                  Scan Expiring Members Now
                </Button>
              </div>

              {/* Reminder Thresholds */}
              <div className="space-y-4">
                <div>
                  <label className="block font-bold text-gray-900 text-xs mb-1">
                    Alert Schedule (Days Before Expiry):
                  </label>
                  <p className="text-[11px] text-gray-400 mb-2.5">
                    Click any preset to add/remove, or enter custom days below.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {[7, 5, 3, 2, 1, 0].map((day) => {
                      const isSelected = reminderDays.includes(day);
                      return (
                        <button
                          type="button"
                          key={day}
                          onClick={() => toggleReminderDay(day)}
                          className={`px-3 py-1.5 rounded-xl border font-bold text-xs transition-all flex items-center gap-1.5 ${
                            isSelected
                              ? 'bg-[#171717] text-white border-[#171717] shadow-sm'
                              : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                          }`}
                        >
                          {isSelected && <Check className="w-3.5 h-3.5 text-[#FF7A00]" />}
                          <span>
                            {day === 0
                              ? 'On Expiry Day (0)'
                              : `${day} ${day === 1 ? 'Day' : 'Days'} Before`}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Custom days input */}
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 max-w-md">
                  <input
                    type="text"
                    inputMode="numeric"
                    aria-label="Custom reminder days before expiry"
                    placeholder="Enter days (e.g. 24, 15, 10)"
                    value={customDayInput}
                    onChange={(e) => setCustomDayInput(e.target.value.replace(/\D/g, ''))}
                    className="flex-1 px-3 py-2 sm:py-1.5 bg-gray-50 rounded-xl border border-gray-200 outline-none text-xs focus:border-[#FF7A00]"
                  />
                  <Button
                    type="button"
                    variant="outlineOrange"
                    size="sm"
                    className="justify-center shrink-0"
                    onClick={addCustomDay}
                  >
                    Add Alert Day
                  </Button>
                </div>

                {/* Active Alert Triggers with Remove Buttons */}
                <div className="p-3.5 bg-gray-50/80 rounded-2xl border border-gray-200/80 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-gray-800 flex items-center gap-1.5">
                      <span>Active Alert Triggers</span>
                      <span className="px-1.5 py-0.2 rounded-full bg-gray-200 text-gray-700 text-[10px]">
                        {reminderDays.length}
                      </span>
                    </span>
                    {reminderDays.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setReminderDays([])}
                        className="text-[11px] text-red-500 hover:text-red-700 font-semibold transition-colors"
                      >
                        Remove All / Clear
                      </button>
                    )}
                  </div>

                  {reminderDays.length === 0 ? (
                    <p className="text-[11px] text-amber-700 bg-amber-50 p-2.5 rounded-xl border border-amber-200">
                      No alert days configured. Click presets above or add a custom day to schedule reminders.
                    </p>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      {reminderDays.map((day) => (
                        <div
                          key={day}
                          className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-xl bg-white border border-gray-200 text-gray-800 text-xs font-semibold shadow-xs hover:border-gray-300 transition-colors"
                        >
                          <span className="text-[11px]">
                            {day === 0
                              ? 'On Expiry Day (0)'
                              : `${day} ${day === 1 ? 'day' : 'days'} before`}
                          </span>
                          <button
                            type="button"
                            title={`Remove ${day === 0 ? 'On Expiry Day' : `${day} ${day === 1 ? 'day' : 'days'} before`} alert`}
                            onClick={() => removeReminderDay(day)}
                            className="w-5 h-5 rounded-lg flex items-center justify-center text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* WhatsApp Toggle */}
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 flex items-center justify-between gap-3 sm:gap-4">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 rounded-xl bg-[#25D366] text-white flex items-center justify-center font-bold shrink-0">
                    <MessageSquare className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-bold text-emerald-950 text-xs">Enable WhatsApp Expiry Dispatch</h4>
                    <p className="text-[11px] text-emerald-700 leading-relaxed">
                      Generate direct one-click WhatsApp messages for members and automated renewal reminders.
                    </p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    aria-label="Enable WhatsApp Expiry Dispatch"
                    checked={whatsappEnabled}
                    onChange={(e) => setWhatsappEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-[#25D366]" />
                </label>
              </div>

              {/* WhatsApp Live Preview Simulation */}
              <div className="p-4 bg-gray-50 rounded-2xl border border-gray-200 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <span className="font-bold text-gray-800 text-xs flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#FF7A00] shrink-0" />
                    <span>Live WhatsApp Alert Preview (Auto-generated for members)</span>
                  </span>
                  <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-lg border border-gray-200 text-[10px] self-start sm:self-auto">
                    {reminderDays.length === 0 ? (
                      <span className="px-2 py-0.5 text-gray-400">No alert triggers set</span>
                    ) : (
                      reminderDays.map((day) => {
                        const isSelected = selectedPreviewDay === day;
                        return (
                          <button
                            type="button"
                            key={day}
                            onClick={() => setSelectedPreviewDay(day)}
                            className={`px-2 py-0.5 rounded font-semibold transition-all whitespace-nowrap ${
                              isSelected
                                ? 'bg-[#171717] text-white shadow-xs'
                                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100'
                            }`}
                          >
                            {day === 0
                              ? 'On Expiry Day'
                              : `${day} ${day === 1 ? 'Day' : 'Days'} Before`}
                          </button>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* WhatsApp Chat Bubble */}
                <div className="bg-[#EFEAE2] p-3 sm:p-4 rounded-xl border border-[#D9D3CA] w-full max-w-lg">
                  <div className="bg-white rounded-lg p-3 text-xs text-gray-800 shadow-sm relative leading-relaxed break-words">
                    <p>{generatePreviewText()}</p>
                    <div className="flex items-center justify-end gap-1 mt-1 text-[9px] text-gray-400">
                      <span>Just now</span>
                      <span className="text-[#34B7F1] font-bold">✓✓</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                <span className="text-[11px] text-gray-400 text-center sm:text-left">
                  Standardized verified WhatsApp message format with gym contact & member info.
                </span>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="w-full sm:w-auto justify-center shrink-0"
                  isLoading={updateProfileMutation.isPending}
                >
                  Save Expiry & WhatsApp Settings
                </Button>
              </div>
            </form>
          )}

          {/* TAB 3: FitCore SaaS Plan */}
          {activeTab === 'saas' && (
            <div className="space-y-6 text-xs">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-gray-100">
                <div>
                  <h3 className="text-base font-bold text-[#171717]">FitCore SaaS Subscription</h3>
                  <p className="text-gray-500 text-[11px] mt-0.5">
                    Platform billing, active license, and automated WhatsApp alert services.
                  </p>
                </div>

                {user?.isSuperAdmin && (
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    leftIcon={<ShieldPlus className="w-4 h-4" />}
                    onClick={() => setIsSuperPlanModalOpen(true)}
                  >
                    + Create Plan (Superadmin)
                  </Button>
                )}
              </div>

              {subscriptionSuccess && (
                <div className="p-4 bg-emerald-50/90 border border-emerald-300 rounded-2xl space-y-2 text-xs animate-in fade-in">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xl">🎉</span>
                      <h4 className="font-extrabold text-sm text-emerald-900">
                        FitCore Subscription Activated Successfully!
                      </h4>
                    </div>
                    <button
                      onClick={() => setSubscriptionSuccess(null)}
                      className="text-emerald-700 hover:text-emerald-900 font-bold p-1 text-sm"
                    >
                      ✕
                    </button>
                  </div>
                  <p className="text-emerald-800 leading-relaxed">
                    Congratulations! A WhatsApp notification with your plan details and expiration date has been sent to your gym mobile{' '}
                    <strong className="font-mono font-bold">({subscriptionSuccess.targetPhone || gym?.phone})</strong>.
                  </p>
                </div>
              )}

              {saasMessage && !subscriptionSuccess && (
                <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl font-semibold flex items-center gap-2">
                  <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{saasMessage}</span>
                </div>
              )}

              {/* Current Active Plan Status Card */}
              <div className="p-5 bg-[#171717] text-white rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-subtle border border-neutral-800">
                <div className="space-y-1">
                  <span className="text-[10px] uppercase font-bold text-[#FF7A00]">
                    {saasStatus?.saasStatus === 'trial' ? 'Free Trial License' : 'Active Subscription'}
                  </span>
                  <h4 className="text-xl font-extrabold text-white">
                    {saasStatus?.activePlan?.name || 'FitCore Gym License'}
                  </h4>
                  <p className="text-xs text-gray-400">
                    {saasStatus?.isExpired ? (
                      <span className="text-red-400 font-bold">
                        Expired on{' '}
                        {new Date(saasStatus.saasExpiresAt).toLocaleDateString('en-IN', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })}{' '}
                        • WhatsApp alerts halted
                      </span>
                    ) : (
                      <span>
                        Valid until{' '}
                        <strong className="text-white">
                          {saasStatus?.saasExpiresAt
                            ? new Date(saasStatus.saasExpiresAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: '2-digit',
                                year: 'numeric',
                              })
                            : 'Active'}
                        </strong>{' '}
                        ({saasStatus?.daysLeft ?? 7} days remaining)
                      </span>
                    )}
                  </p>
                </div>

                <div className="flex items-center gap-2.5">
                  <span
                    className={`px-3.5 py-1.5 rounded-full text-xs font-bold border ${
                      saasStatus?.isExpired
                        ? 'bg-red-500/20 text-red-400 border-red-500/30'
                        : saasStatus?.saasStatus === 'trial'
                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                    }`}
                  >
                    {saasStatus?.isExpired
                      ? 'Expired'
                      : saasStatus?.saasStatus === 'trial'
                      ? `${(saasStatus?.daysLeft )}-Day Trial`
                      : 'Active License'}
                  </span>
                </div>
              </div>

              {/* Available Plans from MongoDB */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-gray-900">
                    {saasStatus?.isExpired ? 'Renew Subscription' : 'Extend / Upgrade Subscription'}
                  </h4>
                  <span className="text-[11px] text-gray-400">Secure Razorpay UPI & Cards</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {saasPlans.map((plan) => {
                    const basePrice = Number(plan.price ?? plan.priceMonthly ?? 0);
                    const hasOriginal = plan.originalPrice && plan.originalPrice > basePrice;
                    const planDiscountPct = hasOriginal
                      ? Math.round(((plan.originalPrice - basePrice) / plan.originalPrice) * 100)
                      : 0;

                    return (
                    <div
                      key={plan._id}
                      className={`p-5 rounded-2xl border transition-all flex flex-col justify-between relative ${
                        plan.badge
                          ? 'border-[#FF7A00] bg-orange-50/20 shadow-xs'
                          : 'border-gray-200 bg-white hover:border-gray-300'
                      }`}
                    >
                      {plan.badge && (
                        <span className="absolute -top-2.5 right-4 px-2 py-0.5 rounded-full bg-[#FF7A00] text-white text-[9px] font-extrabold uppercase tracking-wider">
                          {plan.badge}
                        </span>
                      )}

                      <div className="space-y-3">
                        <div>
                          <h5 className="font-extrabold text-sm text-gray-900">{plan.name}</h5>
                          <p className="text-[11px] text-gray-500 mt-0.5">{plan.description}</p>
                        </div>

                        <div className="py-1.5 border-t border-gray-100">
                          <div className="flex items-baseline gap-2 flex-wrap">
                            {hasOriginal && (
                              <span className="text-sm font-bold text-gray-400 line-through">
                                ₹{Number(plan.originalPrice).toLocaleString('en-IN')}
                              </span>
                            )}
                            <span className="text-2xl font-extrabold text-gray-900">
                              ₹{basePrice.toLocaleString('en-IN')}
                            </span>
                            <span className="text-xs text-gray-500">
                              / {plan.duration || 1} {plan.durationUnit || 'month(s)'}
                            </span>
                          </div>
                          {hasOriginal && (
                            <div className="mt-1">
                              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                                {planDiscountPct}% OFF
                              </span>
                            </div>
                          )}
                        </div>

                        <div className="space-y-1.5 text-[11px] text-gray-600">
                          {(plan.features || [
                            'Unlimited Gym Members',
                            'Automated WhatsApp Alerts',
                            'Payment & Dues Tracking',
                          ]).slice(0, 3).map((feat, idx) => (
                            <div key={idx} className="flex items-center gap-1.5">
                              <Check className="w-3.5 h-3.5 text-[#FF7A00] shrink-0" />
                              <span>{feat}</span>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="pt-5">
                        <button
                          type="button"
                          onClick={() => navigate(`/saas-checkout?planId=${plan._id}`)}
                          className="w-full py-2 px-3 rounded-xl bg-[#171717] hover:bg-[#FF7A00] text-white font-bold text-xs transition-colors flex items-center justify-center gap-1.5 shadow-xs"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Buy / Renew Plan</span>
                        </button>
                      </div>
                    </div>
                  );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Superadmin Modal for creating custom SaaS Plans in MongoDB */}
      <SuperadminPlanModal
        isOpen={isSuperPlanModalOpen}
        onClose={() => setIsSuperPlanModalOpen(false)}
      />

      {/* WhatsApp Mobile Verification Modal */}
      <Modal
        isOpen={isVerifyModalOpen}
        onClose={() => setIsVerifyModalOpen(false)}
        maxWidth="max-w-md"
      >
        <div className="flex flex-col flex-1 min-h-0 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[#25D366]/20 flex items-center justify-center text-[#128C7E]">
                <MessageSquare className="w-4 h-4 text-[#25D366]" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-gray-900">Verify Mobile via WhatsApp</h3>
                <p className="text-[10px] text-gray-500">Fast & secure OTP verification</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsVerifyModalOpen(false)}
              className="text-gray-400 hover:text-gray-600 p-1 rounded-lg"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-6 space-y-4 overflow-y-auto flex-1 min-h-0 text-xs">
            {verifyError && (
              <div className="p-3 bg-red-50 text-red-600 rounded-xl text-xs font-semibold">
                {verifyError}
              </div>
            )}

            {verifySuccess && (
              <div className="p-3 bg-emerald-50 text-emerald-800 rounded-xl text-xs font-semibold flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{verifySuccess}</span>
              </div>
            )}

            {!verifySuccess && (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block text-gray-700 font-semibold mb-1">
                    Mobile Number to Verify
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        disabled={verifyOtpSent}
                        value={verifyPhone}
                        onChange={(e) => setVerifyPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                        placeholder="e.g. 9876543210"
                        className="w-full pl-9 pr-3 py-2 bg-gray-50 rounded-xl border border-gray-200 text-xs focus:bg-white focus:border-emerald-500 outline-none"
                      />
                    </div>
                    {!verifyOtpSent ? (
                      <button
                        type="button"
                        disabled={isSendingVerifyOtp || !verifyPhone.trim()}
                        onClick={handleSendVerifyOtp}
                        className="px-4 py-2 bg-[#25D366] hover:bg-[#20ba5a] text-white font-bold text-xs rounded-xl transition flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isSendingVerifyOtp ? 'Sending...' : 'Send OTP'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setVerifyOtpSent(false);
                          setVerifyOtp('');
                        }}
                        className="px-3 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-xs rounded-xl"
                      >
                        Edit
                      </button>
                    )}
                  </div>
                </div>

                {verifyOtpSent && (
                  <div className="p-3.5 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
                    <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
                      <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span>Verification code sent to WhatsApp. Please check your inbox.</span>
                    </div>

                    <div>
                      <label className="block text-gray-700 font-semibold mb-1">
                        Enter 6-Digit WhatsApp OTP
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          maxLength={6}
                          placeholder="123456"
                          value={verifyOtp}
                          onChange={(e) => setVerifyOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                          className="w-full pl-9 pr-3 py-2 bg-white rounded-xl border border-gray-200 text-sm font-mono font-bold tracking-widest text-center focus:border-emerald-500 outline-none"
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-gray-500">
                      <button
                        type="button"
                        disabled={verifyCountdown > 0 || isSendingVerifyOtp}
                        onClick={handleSendVerifyOtp}
                        className="text-emerald-700 hover:underline font-semibold disabled:text-gray-400 disabled:no-underline"
                      >
                        {verifyCountdown > 0 ? `Resend in ${verifyCountdown}s` : 'Resend WhatsApp OTP'}
                      </button>
                    </div>

                    <Button
                      type="button"
                      variant="primary"
                      size="md"
                      isLoading={isConfirmingVerifyOtp}
                      disabled={verifyOtp.length !== 6}
                      onClick={handleConfirmVerifyOtp}
                      className="w-full bg-[#25D366] hover:bg-[#20ba5a] text-white border-none mt-2"
                    >
                      Confirm & Verify Mobile Number
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default SettingsPage;
