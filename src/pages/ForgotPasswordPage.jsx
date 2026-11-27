import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Dumbbell,
  Mail,
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  CheckCircle2,
  KeyRound,
  MessageSquare,
  ArrowLeft,
  ShieldCheck,
} from 'lucide-react';
import Button from '../components/ui/Button';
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

export const ForgotPasswordPage = () => {
  const navigate = useNavigate();

  // Multi-step flow: 'request' | 'verify_reset' | 'success'
  const [step, setStep] = useState('request');

  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [maskedPhone, setMaskedPhone] = useState('');
  const [maskedTarget, setMaskedTarget] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [successInfo, setSuccessInfo] = useState('');

  // Resend countdown
  const [countdown, setCountdown] = useState(0);

  useEffect(() => {
    let timer;
    if (countdown > 0) {
      timer = setTimeout(() => setCountdown(countdown - 1), 1000);
    }
    return () => clearTimeout(timer);
  }, [countdown]);

  // Request Reset OTP via Email or WhatsApp
  const handleRequestOtp = async (e) => {
    if (e) e.preventDefault();
    setError('');
    setSuccessInfo('');

    if (!identifier.trim()) {
      setFieldErrors({ identifier: 'Please enter your registered email address or mobile number' });
      return;
    }

    try {
      setIsLoading(true);
      const res = await apiClient.post('/auth/forgot-password', {
        identifier: identifier.trim(),
      });

      if (res.success) {
        const target =
          res.data?.maskedTarget ||
          (res.data?.maskedEmail && res.data?.maskedPhone
            ? `${res.data.maskedEmail} & ${res.data.maskedPhone}`
            : res.data?.maskedEmail || res.data?.maskedPhone || 'your registered account');
        setMaskedPhone(res.data?.maskedPhone || '');
        setMaskedTarget(target);
        setSuccessInfo(res.message || `OTP sent to ${target}`);
        setStep('verify_reset');
        setCountdown(60);
      }
    } catch (err) {
      setError(err.message || 'Failed to send reset code. Please check your details.');
    } finally {
      setIsLoading(false);
    }
  };

  // Submit Reset Password with OTP
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setError('');

    const newErrors = {};
    if (!otp.trim()) {
      newErrors.otp = 'Please enter the 6-digit verification OTP';
    } else if (otp.trim().length !== 6) {
      newErrors.otp = 'OTP must be exactly 6 digits';
    }

    if (!newPassword || newPassword.length < 6) {
      newErrors.newPassword = 'New password must be at least 6 characters long';
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your new password';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    try {
      setIsLoading(true);
      const res = await apiClient.post('/auth/reset-password', {
        identifier: identifier.trim(),
        otp: otp.trim(),
        newPassword,
      });

      if (res.success) {
        setStep('success');
      }
    } catch (err) {
      setError(err.message || 'Invalid or expired OTP code.');
    } finally {
      setIsLoading(false);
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

        <h2 className="text-2xl sm:text-3xl font-extrabold text-[#171717] tracking-tight">
          {step === 'success' ? 'Password Reset Complete' : 'Reset Your Password'}
        </h2>
        <p className="mt-2 text-xs sm:text-sm text-gray-500">
          {step === 'request' &&
            'Receive an instant verification OTP on your registered email address or WhatsApp to regain access.'}
          {step === 'verify_reset' &&
            `Enter the 6-digit OTP code sent to ${maskedTarget || 'your registered account'}.`}
          {step === 'success' &&
            'Your password has been securely updated. You can now sign in to your gym.'}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4">
        <div className="bg-white py-8 px-6 sm:px-10 rounded-3xl shadow-subtle border border-gray-100 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          {successInfo && step === 'verify_reset' && (
            <div className="p-3.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{successInfo}</span>
            </div>
          )}

          {/* STEP 1: Enter email or phone */}
          {step === 'request' && (
            <form noValidate onSubmit={handleRequestOtp} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  Registered Email Address or Mobile Number
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. owner@gym.com or 9876543210"
                    value={identifier}
                    onChange={(e) => {
                      setIdentifier(e.target.value);
                      if (fieldErrors.identifier) setFieldErrors((prev) => ({ ...prev, identifier: '' }));
                    }}
                    className={`w-full pl-10 pr-3 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-colors ${
                      fieldErrors.identifier
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                        : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                    }`}
                  />
                </div>
                {fieldErrors.identifier && (
                  <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                    <span>⚠️</span> {fieldErrors.identifier}
                  </p>
                )}
                <p className="text-[11px] text-gray-400 mt-1.5 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 inline" />
                  A 6-digit OTP will be dispatched to your registered email or WhatsApp.
                </p>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isLoading}
                className="w-full mt-2"
              >
                Send Verification OTP <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>

              <div className="text-center pt-3 border-t border-gray-100">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 hover:text-gray-900"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Sign In
                </Link>
              </div>
            </form>
          )}

          {/* STEP 2: Enter OTP & New Password */}
          {step === 'verify_reset' && (
            <form noValidate onSubmit={handleResetPassword} className="space-y-4 text-xs">
              {/* Notification info */}
              <div className="bg-emerald-50/60 border border-emerald-100 p-3.5 rounded-2xl space-y-1.5">
                <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Verification Code Dispatched</span>
                </div>
                <p className="text-[11px] text-emerald-700">
                  Please check your inbox on <strong>{maskedTarget || maskedPhone}</strong> for the 6-digit code.
                </p>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  6-Digit Verification OTP *
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => {
                      setOtp(e.target.value.replace(/\D/g, '').slice(0, 6));
                      if (fieldErrors.otp) setFieldErrors((prev) => ({ ...prev, otp: '' }));
                    }}
                    className={`w-full pl-10 pr-3 py-2.5 rounded-xl border outline-none text-xs sm:text-sm tracking-widest font-mono font-bold text-center transition-colors ${
                      fieldErrors.otp
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                        : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                    }`}
                  />
                </div>
                {fieldErrors.otp && (
                  <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                    <span>⚠️</span> {fieldErrors.otp}
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">New Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="At least 6 characters"
                    value={newPassword}
                    onChange={(e) => {
                      setNewPassword(e.target.value);
                      if (fieldErrors.newPassword) setFieldErrors((prev) => ({ ...prev, newPassword: '' }));
                    }}
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-colors ${
                      fieldErrors.newPassword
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

                {newPassword && (
                  <div className="mt-2 space-y-1 animate-in fade-in">
                    {(() => {
                      const pwd = calculatePasswordStrength(newPassword);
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

                {fieldErrors.newPassword && (
                  <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                    <span>⚠️</span> {fieldErrors.newPassword}
                  </p>
                )}
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">Confirm New Password *</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => {
                      setConfirmPassword(e.target.value);
                      if (fieldErrors.confirmPassword) setFieldErrors((prev) => ({ ...prev, confirmPassword: '' }));
                    }}
                    className={`w-full pl-10 pr-10 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-colors ${
                      fieldErrors.confirmPassword
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-1 focus:ring-red-400'
                        : 'border-gray-200 bg-gray-50 focus:bg-white focus:border-[#FF7A00]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="text-red-500 text-[11px] font-medium mt-1 flex items-center gap-1 animate-in fade-in">
                    <span>⚠️</span> {fieldErrors.confirmPassword}
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  disabled={countdown > 0 || isLoading}
                  onClick={handleRequestOtp}
                  className="text-[11px] font-semibold text-[#FF7A00] hover:underline disabled:text-gray-400 disabled:no-underline"
                >
                  {countdown > 0 ? `Resend OTP in ${countdown}s` : 'Resend Verification OTP'}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStep('request');
                    setOtp('');
                    setError('');
                  }}
                  className="text-[11px] text-gray-400 hover:text-gray-600"
                >
                  Change identifier
                </button>
              </div>

              <Button
                type="submit"
                variant="primary"
                size="lg"
                isLoading={isLoading}
                className="w-full mt-2"
              >
                Reset Password & Sign In
              </Button>
            </form>
          )}

          {/* STEP 3: Success state */}
          {step === 'success' && (
            <div className="text-center space-y-5 py-4">
              <div className="w-14 h-14 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-600 shadow-sm">
                <ShieldCheck className="w-8 h-8" />
              </div>

              <div className="space-y-1">
                <h3 className="text-base font-bold text-gray-900">Password Changed Successfully!</h3>
                <p className="text-xs text-gray-500">
                  Your credentials have been securely updated. You can now log into your gym workspace.
                </p>
              </div>

              <Button
                type="button"
                variant="primary"
                size="lg"
                className="w-full"
                onClick={() => navigate('/login')}
              >
                Sign In to Your Gym →
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordPage;
