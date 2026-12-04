import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Building2,
  User,
  Mail,
  Phone,
  Lock,
  Eye,
  EyeOff,
  Crown,
  CheckCircle2,
  MessageCircle,
  KeyRound,
  ShieldCheck,
  Check,
  Zap,
  ArrowRight,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';
import AuthBrandingPanel from '../components/auth/AuthBrandingPanel';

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
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [marketingConsent, setMarketingConsent] = useState(false);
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
    if (!acceptTerms) {
      newErrors.acceptTerms = 'Please accept the Terms of Service and Privacy Policy to continue';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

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
        acceptTerms,
        marketingConsent,
      });

      navigate('/onboarding');
    } catch (err) {
      setError(err.message || 'Failed to create gym account. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col lg:flex-row font-sans selection:bg-[#FF7A00] selection:text-white overflow-x-hidden">
      {/* Left Branding Panel (~40% width on desktop) */}
      <AuthBrandingPanel />

      {/* Right Registration Panel (~60% width on desktop) */}
      <div className="relative flex-1 bg-[#F8F9FA] flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:px-12 overflow-hidden">
        {/* Subtle Decorative Corner Accents */}
        <div
          className="hidden sm:block absolute -bottom-16 -left-12 w-56 h-56 rounded-full pointer-events-none opacity-25 blur-2xl"
          style={{ background: 'radial-gradient(circle, #FF9A3C 0%, transparent 70%)' }}
        />
        <div
          className="hidden sm:block absolute -bottom-20 -right-12 w-64 h-64 rounded-full pointer-events-none opacity-20 blur-2xl"
          style={{ background: 'radial-gradient(circle, #FF9A3C 0%, transparent 70%)' }}
        />

        <div className="relative z-10 w-full max-w-[540px] space-y-6">
          {/* Header */}
          <div className="text-center space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFF2E2] border border-[#FFD9B3] text-[#E66E00] text-xs font-bold shadow-2xs">
              <Crown className="w-3.5 h-3.5 text-[#FF7A00]" />
              <span>7-Day Free Trial • Instant Setup</span>
            </div>

            <h2 className="text-2xl sm:text-[32px] font-extrabold text-[#111827] tracking-tight leading-tight">
              Create Your <span className="text-[#FF7A00]">Gym Account</span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
              Get your independent multi-tenant gym management workspace in seconds.
            </p>
          </div>

          {/* Registration Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_14px_40px_-15px_rgba(17,24,39,0.09)] border border-gray-200/70 space-y-5">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
                {error}
              </div>
            )}

            <form noValidate onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Official Gym Name */}
              <div>
                <label className="block font-semibold text-gray-800 mb-1.5">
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
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-all ${
                      fieldErrors.gymName
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                        : 'border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/10'
                    }`}
                  />
                </div>
                {fieldErrors.gymName && (
                  <p className="text-red-500 text-[11px] font-medium mt-1">
                    {fieldErrors.gymName}
                  </p>
                )}
              </div>

              {/* Owner Name + Phone Number */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block font-semibold text-gray-800 mb-1.5">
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
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-all ${
                        fieldErrors.name
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                          : 'border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/10'
                      }`}
                    />
                  </div>
                  {fieldErrors.name && (
                    <p className="text-red-500 text-[11px] font-medium mt-1">
                      {fieldErrors.name}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="font-semibold text-gray-800">Phone Number *</label>
                    {isPhoneVerified && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        <Check className="w-3 h-3" /> Verified
                      </span>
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
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-all ${
                        isPhoneVerified
                          ? 'bg-emerald-50/50 text-emerald-900 border-emerald-200'
                          : fieldErrors.phone
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                          : 'bg-gray-50/70 border-gray-200 focus:bg-white focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/10'
                      }`}
                    />
                  </div>
                  {fieldErrors.phone && (
                    <p className="text-red-500 text-[11px] font-medium mt-1">
                      {fieldErrors.phone}
                    </p>
                  )}

                  {/* WhatsApp OTP Verification */}
                  <div className="mt-2 space-y-2">
                    {isPhoneVerified ? (
                      <div className="px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center justify-between">
                        <div className="flex items-center gap-1.5 font-semibold">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          <span>WhatsApp Verified</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsPhoneVerified(false);
                            setOtpSent(false);
                            setOtp('');
                            setVerificationToken('');
                          }}
                          className="text-[10px] text-emerald-700 hover:underline font-bold"
                        >
                          Change
                        </button>
                      </div>
                    ) : !otpSent ? (
                      <button
                        type="button"
                        onClick={handleSendOtp}
                        disabled={isSendingOtp || !formData.phone.trim()}
                        className="w-full flex items-center justify-center gap-2 py-2 px-3 rounded-xl bg-[#ECFDF5] hover:bg-[#D1FAE5] text-[#047857] font-bold text-[11px] leading-tight transition-colors border border-[#A7F3D0] disabled:opacity-55 disabled:cursor-not-allowed"
                      >
                        <MessageCircle className="w-4 h-4 text-[#16A34A] shrink-0" />
                        <span className="text-left">
                          {isSendingOtp ? 'Sending WhatsApp OTP...' : 'Verify Mobile via WhatsApp OTP'}
                        </span>
                      </button>
                    ) : (
                      <div className="p-2.5 bg-emerald-50/70 rounded-xl border border-emerald-200 space-y-2">
                        <div className="flex gap-1.5">
                          <div className="relative flex-1">
                            <KeyRound className="w-3.5 h-3.5 text-gray-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              maxLength={6}
                              placeholder="6-digit OTP"
                              value={otp}
                              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              className="w-full pl-7 pr-2 py-1.5 bg-white rounded-lg border border-gray-200 text-xs font-mono font-bold tracking-wider outline-none focus:border-emerald-500"
                            />
                          </div>
                          <button
                            type="button"
                            disabled={isVerifyingOtp || otp.length !== 6}
                            onClick={handleVerifyOtp}
                            className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] disabled:opacity-50 transition"
                          >
                            {isVerifyingOtp ? '...' : 'Verify'}
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={countdown > 0 || isSendingOtp}
                          onClick={handleSendOtp}
                          className="text-[10px] text-emerald-700 hover:underline font-semibold disabled:text-gray-400 disabled:no-underline"
                        >
                          {countdown > 0 ? `Resend in ${countdown}s` : 'Resend OTP'}
                        </button>
                      </div>
                    )}

                    {otpError && <p className="text-[11px] text-red-500 font-semibold">{otpError}</p>}
                    {otpMessage && !isPhoneVerified && (
                      <p className="text-[11px] text-emerald-600 font-semibold">{otpMessage}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Work Email & Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
                <div>
                  <label className="block font-semibold text-gray-800 mb-1.5">
                    Work Email Address *
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="email"
                      placeholder="e.g. arjun@ironforce.com"
                      value={formData.email}
                      onChange={(e) => {
                        setFormData({ ...formData, email: e.target.value });
                        if (fieldErrors.email) setFieldErrors((prev) => ({ ...prev, email: '' }));
                      }}
                      className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-all ${
                        fieldErrors.email
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                          : 'border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/10'
                      }`}
                    />
                  </div>
                  {fieldErrors.email && (
                    <p className="text-red-500 text-[11px] font-medium mt-1">
                      {fieldErrors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-gray-800 mb-1.5">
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
                        if (fieldErrors.password)
                          setFieldErrors((prev) => ({ ...prev, password: '' }));
                      }}
                      className={`w-full pl-10 pr-10 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-all ${
                        fieldErrors.password
                          ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                          : 'border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/10'
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {formData.password && (
                    <div className="mt-2 space-y-1">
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
                    <p className="text-red-500 text-[11px] font-medium mt-1">
                      {fieldErrors.password}
                    </p>
                  )}
                </div>
              </div>

              {/* Benefits Highlight Box */}
              <div className="bg-[#FFF7ED] p-4 rounded-2xl border border-[#FFEDD5] space-y-2 text-[11px] sm:text-xs text-gray-700">
                <div className="flex items-center gap-1.5 font-extrabold text-[#EA580C] uppercase tracking-wider text-[11px]">
                  <Zap className="w-3.5 h-3.5 text-[#FF7A00] fill-[#FF7A00]" />
                  <span>What You Get Immediately:</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FF7A00] shrink-0" />
                  <span>Isolated tenant workspace with automatic FG member codes</span>
                </div>
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#FF7A00] shrink-0" />
                  <span>Payment recording, printable PDF receipts, and expiry reminders</span>
                </div>
              </div>

              {/* Legal Consent & Age Confirmation */}
              <div className="space-y-2.5 pt-1">
                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => {
                      setAcceptTerms(e.target.checked);
                      if (fieldErrors.acceptTerms) {
                        setFieldErrors((prev) => ({ ...prev, acceptTerms: '' }));
                      }
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#FF7A00] focus:ring-[#FF7A00]"
                  />
                  <span className="text-[11px] sm:text-xs text-gray-600 leading-relaxed">
                    I confirm I am at least 18 years old (or the age of majority in my country) and agree to the{' '}
                    <Link
                      to="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#FF7A00] hover:underline"
                    >
                      Terms of Service
                    </Link>{' '}
                    and{' '}
                    <Link
                      to="/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-[#FF7A00] hover:underline"
                    >
                      Privacy Policy
                    </Link>
                    . <span className="text-red-500">*</span>
                  </span>
                </label>
                {fieldErrors.acceptTerms && (
                  <p className="text-red-500 text-[11px] font-medium pl-6">
                    {fieldErrors.acceptTerms}
                  </p>
                )}

                <label className="flex items-start gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={marketingConsent}
                    onChange={(e) => setMarketingConsent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-[#FF7A00] focus:ring-[#FF7A00]"
                  />
                  <span className="text-[11px] sm:text-xs text-gray-500 leading-relaxed">
                    Send me product updates and promotional offers via email or WhatsApp (optional; transactional OTP and security alerts are sent regardless).
                  </span>
                </label>
              </div>

              {/* Primary Orange Gradient CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF6A00] hover:from-[#FF7A00] hover:to-[#E65C00] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FF7A00]/25 hover:shadow-xl hover:shadow-[#FF7A00]/30 transition-all duration-200 active:scale-[0.99] disabled:opacity-60"
              >
                <span>{isSubmitting ? 'Creating Workspace...' : 'Register Gym & Launch Dashboard'}</span>
                {!isSubmitting && <ArrowRight className="w-4 h-4" />}
              </button>
            </form>

            {/* Sign In Link */}
            <div className="text-center pt-3 border-t border-gray-100 text-xs text-gray-500">
              <span>Already have a gym account? </span>
              <Link to="/login" className="font-bold text-[#FF7A00] hover:underline">
                Sign In Here
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
