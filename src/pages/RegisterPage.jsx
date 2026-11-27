import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Dumbbell,
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Sparkles,
  CheckCircle2,
  MessageSquare,
  KeyRound,
  ShieldCheck,
  Check,
} from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';

const calculatePasswordStrength = (pass) => {
  if (!pass) return { score: 0, label: '', color: '', text: '' };
  let score = 0;
  if (pass.length >= 8) score++;
  if (/[A-Z]/.test(pass) && /[a-z]/.test(pass)) score++;
  if (/[0-9]/.test(pass)) score++;
  if (/[^A-Za-z0-9]/.test(pass)) score++;

  if (score <= 1) return { score: 1, label: 'Weak', color: 'bg-red-500', text: 'text-red-500' };
  if (score === 2) return { score: 2, label: 'Fair', color: 'bg-amber-500', text: 'text-amber-500' };
  if (score === 3) return { score: 3, label: 'Good', color: 'bg-blue-500', text: 'text-blue-500' };
  return { score: 4, label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-500' };
};

export const RegisterPage = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [formData, setFormData] = useState({
    name: '',
    gymName: '',
    email: '',
    phone: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  // WhatsApp OTP Verification state
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isPhoneVerified, setIsPhoneVerified] = useState(false);
  const [verificationToken, setVerificationToken] = useState('');
  const [countdown, setCountdown] = useState(0);
  const [otpMessage, setOtpMessage] = useState('');
  const [otpError, setOtpError] = useState('');

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  // Handle Send WhatsApp OTP
  const handleSendOtp = async () => {
    setOtpError('');
    setOtpMessage('');

    if (!formData.phone.trim()) {
      setOtpError('Please enter a 10-digit mobile number first');
      return;
    }

    const cleanPhone = formData.phone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setOtpError('Please enter a valid 10-digit mobile number');
      return;
    }

    try {
      setIsSendingOtp(true);
      const res = await apiClient.post('/auth/send-whatsapp-otp', {
        phone: formData.phone.trim(),
        purpose: 'phone_verification',
      });

      if (res.success) {
        setOtpSent(true);
        setOtpMessage(`Verification code sent to WhatsApp (${res.data?.maskedPhone || 'your mobile'})`);
        setCountdown(60);
      }
    } catch (err) {
      setOtpError(err.message || 'Failed to send WhatsApp OTP. Please try again.');
    } finally {
      setIsSendingOtp(false);
    }
  };

  // Handle Verify WhatsApp OTP
  const handleVerifyOtp = async () => {
    setOtpError('');

    if (!otp.trim() || otp.trim().length !== 6) {
      setOtpError('Please enter the 6-digit OTP code');
      return;
    }

    try {
      setIsVerifyingOtp(true);
      const res = await apiClient.post('/auth/verify-whatsapp-otp', {
        phone: formData.phone.trim(),
        otp: otp.trim(),
        purpose: 'phone_verification',
      });

      if (res.success) {
        setIsPhoneVerified(true);
        setVerificationToken(res.data?.verificationToken || '');
        setOtpMessage('Mobile number verified successfully via WhatsApp!');
        setOtpError('');
      }
    } catch (err) {
      setOtpError(err.message || 'Invalid or expired OTP code');
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const newErrors = {};
    if (!formData.gymName.trim()) {
      newErrors.gymName = 'Please enter official gym name';
    }
    if (!formData.name.trim()) {
      newErrors.name = 'Please enter owner / manager name';
    }
    if (!formData.phone.trim() || formData.phone.trim().length < 10) {
      newErrors.phone = 'Please enter a valid 10-digit mobile number';
    }
    if (!formData.email.trim()) {
      newErrors.email = 'Please enter work email address';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address';
    }
    if (!formData.password || formData.password.length < 6) {
      newErrors.password = 'Password must be at least 6 characters';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    // Require mobile verification via WhatsApp
    if (!isPhoneVerified) {
      setError('Please verify your mobile number via WhatsApp OTP before registering.');
      if (!otpSent) {
        handleSendOtp();
      }
      return;
    }

    try {
      setIsSubmitting(true);
      await register({
        name: formData.name.trim(),
        gymName: formData.gymName.trim(),
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        password: formData.password,
        verificationToken,
      });

      // Redirect into gym setup procedure wizard
      navigate('/onboarding');
    } catch (err) {
      setError(err.message || 'Failed to create gym account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col justify-center py-12 sm:px-6 lg:px-8 selection:bg-[#FF7A00] selection:text-white">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        {/* Brand Logo */}
        <Link to="/" className="inline-flex items-center gap-3 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#171717] flex items-center justify-center text-[#FF7A00] shadow-md">
            <Dumbbell className="w-6 h-6 text-[#FF7A00]" />
          </div>
          <div className="text-left">
            <span className="text-2xl font-extrabold tracking-tight text-[#171717]">
              Fit<span className="text-[#FF7A00]">Core</span>
            </span>
            <p className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase -mt-1">
              Stronger Together
            </p>
          </div>
        </Link>

        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FFF5EB] border border-[#FFE0C2] text-[#FF7A00] text-xs font-semibold mb-3">
          <Sparkles className="w-3.5 h-3.5" />
          <span>14-Day Free Trial • Instant Setup</span>
        </div>

        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717] tracking-tight">
          Create Your Gym Account
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-gray-500">
          Get your independent multi-tenant gym management workspace in seconds.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-lg px-4">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl shadow-subtle border border-gray-100 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          <form noValidate onSubmit={handleSubmit} className="space-y-4 text-xs">
            {/* Gym Information */}
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Official Gym Name *
              </label>
              <div className="relative">
                <Building2 className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="e.g. Iron Force Fitness Club"
                  value={formData.gymName}
                  onChange={(e) => {
                    setFormData({ ...formData, gymName: e.target.value });
                    if (fieldErrors.gymName) setFieldErrors((prev) => ({ ...prev, gymName: '' }));
                  }}
                  className={`w-full pl-10 pr-3 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-colors ${
                    fieldErrors.gymName
                      ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                      : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                  }`}
                />
              </div>
              {fieldErrors.gymName && (
                <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                  <span>⚠️</span> {fieldErrors.gymName}
                </p>
              )}
            </div>

            {/* Owner Information */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Gym Owner / Manager Name *
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. Arjun Singh"
                    value={formData.name}
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: '' }));
                    }}
                    className={`w-full pl-10 pr-3 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-colors ${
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

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="font-semibold text-gray-700">Phone Number *</label>
                  {isPhoneVerified ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      <Check className="w-3 h-3" /> WhatsApp Verified
                    </span>
                  ) : (
                    <span className="text-[11px] text-gray-400">WhatsApp OTP required</span>
                  )}
                </div>
                <div className="relative">
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    disabled={isPhoneVerified}
                    placeholder="e.g. 9876543210"
                    value={formData.phone}
                    onChange={(e) => {
                      const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
                      setFormData({ ...formData, phone: cleaned });
                      if (fieldErrors.phone) setFieldErrors((prev) => ({ ...prev, phone: '' }));
                      if (otpSent) setOtpSent(false);
                      if (isPhoneVerified) setIsPhoneVerified(false);
                    }}
                    className={`w-full pl-10 pr-3 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-colors ${
                      isPhoneVerified
                        ? 'bg-emerald-50/40 text-emerald-900 border-emerald-200'
                        : fieldErrors.phone
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                        : 'bg-gray-50 border-gray-200 focus:bg-white focus:border-[#FF7A00]'
                    }`}
                  />
                </div>
                {fieldErrors.phone && (
                  <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                    <span>⚠️</span> {fieldErrors.phone}
                  </p>
                )}

                {/* Mobile Verification via WhatsApp OTP section */}
                <div className="mt-2 space-y-2">
                  {isPhoneVerified ? (
                    <div className="p-2 rounded-xl bg-emerald-50/70 border border-emerald-200 text-emerald-800 text-[11px] flex items-center justify-between">
                      <div className="flex items-center gap-1.5 font-semibold">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Mobile verified via WhatsApp OTP</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsPhoneVerified(false);
                          setOtpSent(false);
                          setOtp('');
                          setVerificationToken('');
                        }}
                        className="text-[10px] text-emerald-700 hover:underline font-semibold"
                      >
                        Change
                      </button>
                    </div>
                  ) : !otpSent ? (
                    <button
                      type="button"
                      onClick={handleSendOtp}
                      disabled={isSendingOtp || !formData.phone.trim()}
                      className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#25D366]/10 text-[#128C7E] hover:bg-[#25D366]/20 font-bold text-xs transition border border-[#25D366]/30 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <MessageSquare className="w-4 h-4 text-[#25D366]" />
                      {isSendingOtp ? 'Sending WhatsApp OTP...' : 'Verify Mobile via WhatsApp OTP'}
                    </button>
                  ) : (
                    <div className="p-3 bg-emerald-50/60 rounded-xl border border-emerald-200 space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-800">
                        <MessageSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>Code sent to WhatsApp. Please check your messages.</span>
                      </div>

                      <div className="flex gap-2">
                        <div className="relative flex-1">
                          <KeyRound className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            maxLength={6}
                            placeholder="Enter 6-digit OTP"
                            value={otp}
                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                            className="w-full pl-8 pr-2 py-1.5 bg-white rounded-lg border border-gray-200 text-xs font-mono font-bold tracking-wider outline-none focus:border-emerald-500"
                          />
                        </div>
                        <button
                          type="button"
                          disabled={isVerifyingOtp || otp.length !== 6}
                          onClick={handleVerifyOtp}
                          className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-xs disabled:opacity-50 transition"
                        >
                          {isVerifyingOtp ? 'Checking...' : 'Verify'}
                        </button>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-gray-500 pt-0.5">
                        <button
                          type="button"
                          disabled={countdown > 0 || isSendingOtp}
                          onClick={handleSendOtp}
                          className="text-emerald-700 hover:underline font-semibold disabled:text-gray-400 disabled:no-underline"
                        >
                          {countdown > 0 ? `Resend code in ${countdown}s` : 'Resend WhatsApp Code'}
                        </button>
                      </div>
                    </div>
                  )}

                  {otpError && (
                    <p className="text-[11px] text-red-500 font-semibold">{otpError}</p>
                  )}
                  {otpMessage && !isPhoneVerified && (
                    <p className="text-[11px] text-emerald-600 font-semibold">{otpMessage}</p>
                  )}
                </div>
              </div>
            </div>

            {/* Email & Password */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Work Email Address *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    placeholder="arjun@ironforce.com"
                    value={formData.email}
                    onChange={(e) => {
                      setFormData({ ...formData, email: e.target.value });
                      if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    className={`w-full pl-10 pr-3 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-colors ${
                      fieldErrors.email
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                        : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                    }`}
                  />
                </div>
                {fieldErrors.email && (
                  <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                    <span>⚠️</span> {fieldErrors.email}
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Create Password *
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Min 6 characters"
                    value={formData.password}
                    onChange={(e) => {
                      setFormData({ ...formData, password: e.target.value });
                      if (fieldErrors.password) setFieldErrors((prev) => ({ ...prev, password: '' }));
                    }}
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-colors ${
                      fieldErrors.password
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                        : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {formData.password && (
                  <div className="mt-2 space-y-1 animate-in fade-in">
                    {(() => {
                      const pwd = calculatePasswordStrength(formData.password);
                      return (
                        <>
                          <div className="flex items-center justify-between text-[10px]">
                            <span className="text-gray-400">Password strength:</span>
                            <span className={`font-bold ${pwd.text}`}>{pwd.label}</span>
                          </div>
                          <div className="grid grid-cols-4 gap-1 h-1">
                            {[1, 2, 3, 4].map((step) => (
                              <div
                                key={step}
                                className={`h-full rounded-full transition-all duration-300 ${
                                  step <= pwd.score ? pwd.color : 'bg-gray-200'
                                }`}
                              />
                            ))}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {fieldErrors.password && (
                  <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                    <span>⚠️</span> {fieldErrors.password}
                  </p>
                )}
              </div>
            </div>

            {/* Feature Checkpoints */}
            <div className="bg-[#FFF5EB]/60 p-4 rounded-2xl border border-orange-100 space-y-2 text-[11px] text-gray-700">
              <span className="font-bold text-[#FF7A00] uppercase tracking-wider block">
                What you get immediately:
              </span>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FF7A00] shrink-0" />
                <span>Isolated tenant workspace with automatic `FG` member codes</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FF7A00] shrink-0" />
                <span>Payment recording, printable PDF receipts, and expiry reminders</span>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isSubmitting}
              className="w-full mt-2"
            >
              Register Gym & Launch Dashboard →
            </Button>
          </form>

          {/* Login Prompt */}
          <div className="text-center pt-2 border-t border-gray-100 text-xs text-gray-500">
            <span>Already have a gym account? </span>
            <Link to="/login" className="font-bold text-[#FF7A00] hover:underline">
              Sign In Here
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
