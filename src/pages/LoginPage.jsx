import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Mail, Lock, ArrowRight, Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import AuthBrandingPanel from '../components/auth/AuthBrandingPanel';

export const LoginPage = () => {
  const navigate = useNavigate();
  const { login } = useAuth();
  const [formData, setFormData] = useState({
    identifier: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const newErrors = {};
    if (!formData.identifier.trim()) {
      newErrors.identifier = 'Please enter your email address or mobile number';
    }
    if (!formData.password) {
      newErrors.password = 'Please enter your password';
    }

    if (Object.keys(newErrors).length > 0) {
      setFieldErrors(newErrors);
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await login(formData.identifier.trim(), formData.password);
      if (res?.activeGym && !res.activeGym.onboardingCompleted) {
        navigate('/onboarding');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Invalid email/mobile or password');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] flex flex-col lg:flex-row font-sans selection:bg-[#FF7A00] selection:text-white overflow-x-hidden">
      {/* Left Branding Panel (~40% width on desktop) */}
      <AuthBrandingPanel />

      {/* Right Login Panel (~60% width on desktop) */}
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

        <div className="relative z-10 w-full max-w-[480px] space-y-6">
          {/* Header */}
          <div className="text-center space-y-2.5">
            <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#FFF2E2] border border-[#FFD9B3] text-[#E66E00] text-xs font-bold shadow-2xs">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF7A00]" />
              <span>Secure Gym Workspace • Welcome Back</span>
            </div>

            <h2 className="text-2xl sm:text-[32px] font-extrabold text-[#111827] tracking-tight leading-tight">
              Sign In to <span className="text-[#FF7A00]">Your Gym</span>
            </h2>
            <p className="text-xs sm:text-sm text-gray-500 max-w-md mx-auto">
              Enter your gym credentials to access your management dashboard.
            </p>
          </div>

          {/* Login Card */}
          <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-[0_14px_40px_-15px_rgba(17,24,39,0.09)] border border-gray-200/70 space-y-5">
            {error && (
              <div className="p-3.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
                {error}
              </div>
            )}

            <form noValidate onSubmit={handleSubmit} className="space-y-4 text-xs">
              {/* Email or Mobile Number */}
              <div>
                <label className="block font-semibold text-gray-800 mb-1.5">
                  Email Address or Mobile Number *
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="owner@yourgym.com or 9876543210"
                    value={formData.identifier}
                    onChange={(e) => {
                      setFormData({ ...formData, identifier: e.target.value });
                      if (fieldErrors.identifier)
                        setFieldErrors((prev) => ({ ...prev, identifier: '' }));
                    }}
                    className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border outline-none text-xs sm:text-sm transition-all ${
                      fieldErrors.identifier
                        ? 'border-red-400 bg-red-50/20 focus:border-red-500 focus:ring-2 focus:ring-red-100'
                        : 'border-gray-200 bg-gray-50/70 focus:bg-white focus:border-[#FF7A00] focus:ring-2 focus:ring-[#FF7A00]/10'
                    }`}
                  />
                </div>
                {fieldErrors.identifier && (
                  <p className="text-red-500 text-[11px] font-medium mt-1">
                    {fieldErrors.identifier}
                  </p>
                )}
              </div>

              {/* Password */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block font-semibold text-gray-800">Password *</label>
                  <Link
                    to="/forgot-password"
                    className="text-[11px] font-semibold text-[#FF7A00] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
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
                {fieldErrors.password && (
                  <p className="text-red-500 text-[11px] font-medium mt-1">
                    {fieldErrors.password}
                  </p>
                )}
              </div>

              {/* Primary Orange Gradient CTA */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full py-3.5 px-5 rounded-xl bg-gradient-to-r from-[#FF8A00] to-[#FF6A00] hover:from-[#FF7A00] hover:to-[#E65C00] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#FF7A00]/25 hover:shadow-xl hover:shadow-[#FF7A00]/30 transition-all duration-200 active:scale-[0.99] disabled:opacity-60"
              >
                <span>{isSubmitting ? 'Signing In...' : 'Sign In to Gym'}</span>
                {!isSubmitting && <ArrowRight className="w-4 h-4" />}
              </button>

              <p className="text-center text-[11px] text-gray-400 leading-relaxed">
                By signing in, you agree to our{' '}
                <Link to="/terms" className="text-gray-600 font-semibold hover:text-[#FF7A00] hover:underline">
                  Terms of Service
                </Link>{' '}
                and{' '}
                <Link to="/privacy" className="text-gray-600 font-semibold hover:text-[#FF7A00] hover:underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </form>

            {/* Register Prompt */}
            <div className="text-center pt-3 border-t border-gray-100 text-xs text-gray-500">
              <span>Don't have a gym account yet? </span>
              <Link to="/register" className="font-bold text-[#FF7A00] hover:underline">
                Create Gym Account →
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
