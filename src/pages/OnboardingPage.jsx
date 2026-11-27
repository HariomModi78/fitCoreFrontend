import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Dumbbell,
  Building2,
  Phone,
  Mail,
  MapPin,
  Layers,
  CreditCard,
  UserPlus,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  Plus,
  Trash2,
} from 'lucide-react';
import Button from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/apiClient';

export const OnboardingPage = () => {
  const navigate = useNavigate();
  const { gym, setGym, user } = useAuth();
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Step 1: Gym Info (Auto-populated with verified phone & email from registration)
  const [gymDetails, setGymDetails] = useState({
    name: gym?.name || '',
    phone: (gym?.phone && gym.phone !== '0000000000' ? gym.phone : user?.phone) || '',
    email: gym?.email || user?.email || '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    currency: { code: 'INR', symbol: '₹' },
    timezone: 'Asia/Kolkata',
    memberCodePrefix: 'FG',
  });

  // Keep phone & email synchronized with authenticated user / gym state
  React.useEffect(() => {
    if (gym || user) {
      setGymDetails((prev) => ({
        ...prev,
        name: prev.name || gym?.name || '',
        phone: prev.phone || (gym?.phone && gym.phone !== '0000000000' ? gym.phone : user?.phone) || '',
        email: prev.email || gym?.email || user?.email || '',
      }));
    }
  }, [gym, user]);

  // Step 2: Initial Membership Plans
  const [plans, setPlans] = useState([
    { name: 'Monthly Plan', duration: 1, durationUnit: 'months', price: 1200, enabled: true },
    { name: 'Quarterly Plan', duration: 3, durationUnit: 'months', price: 3000, enabled: true },
    { name: 'Half Yearly Plan', duration: 6, durationUnit: 'months', price: 5500, enabled: true },
    { name: 'Yearly Plan', duration: 12, durationUnit: 'months', price: 9000, enabled: false },
  ]);

  // Step 3: Payment Preferences
  const [paymentMethods, setPaymentMethods] = useState(['cash', 'upi', 'card']);

  // Step 4: First Member (Optional)
  const [firstMember, setFirstMember] = useState({
    name: '',
    phone: '',
    email: '',
  });

  const handleTogglePlan = (index) => {
    const updated = [...plans];
    updated[index].enabled = !updated[index].enabled;
    setPlans(updated);
  };

  const handleUpdatePlanPrice = (index, newPrice) => {
    const updated = [...plans];
    updated[index].price = newPrice;
    setPlans(updated);
  };

  const handleTogglePaymentMethod = (method) => {
    if (paymentMethods.includes(method)) {
      setPaymentMethods(paymentMethods.filter((m) => m !== method));
    } else {
      setPaymentMethods([...paymentMethods, method]);
    }
  };

  const handleFinishOnboarding = async () => {
    setError('');
    try {
      setIsSubmitting(true);

      const activePlans = plans
        .filter((p) => p.enabled)
        .map((p) => ({
          name: p.name,
          duration: p.duration,
          durationUnit: p.durationUnit,
          price: parseFloat(p.price) || 0,
        }));

      const payload = {
        gymDetails: {
          name: gymDetails.name,
          phone: gymDetails.phone || user?.phone || gym?.phone || '',
          email: gymDetails.email || user?.email || gym?.email || '',
          currency: gymDetails.currency,
          timezone: gymDetails.timezone,
          memberCodePrefix: gymDetails.memberCodePrefix,
          address: {
            street: gymDetails.street,
            city: gymDetails.city,
            state: gymDetails.state,
            postalCode: gymDetails.postalCode,
          },
        },
        plans: activePlans,
        acceptedPaymentMethods: paymentMethods,
        firstMember:
          firstMember.name.trim() && firstMember.phone.trim() ? firstMember : null,
      };

      const res = await apiClient.post('/gyms/onboarding', payload);
      if (res.success && res.data) {
        setGym(res.data);
        localStorage.setItem('fitcore_gym', JSON.stringify(res.data));
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.message || 'Failed to complete gym setup');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-[#171717] selection:bg-[#FF7A00] selection:text-white flex flex-col justify-between">
      {/* Top Header */}
      <header className="bg-white border-b border-gray-100 py-4 px-6 sm:px-10 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#171717] flex items-center justify-center text-[#FF7A00]">
            <Dumbbell className="w-5 h-5 text-[#FF7A00]" />
          </div>
          <div>
            <span className="font-extrabold text-base tracking-tight text-[#171717]">
              Fit<span className="text-[#FF7A00]">Core</span>
            </span>
            <span className="text-[11px] text-gray-400 ml-2 font-medium">Gym Setup Wizard</span>
          </div>
        </div>

        <div className="text-xs text-gray-500 font-semibold">
          Step {currentStep} of 4
        </div>
      </header>

      {/* Main Wizard Content Area */}
      <main className="max-w-2xl w-full mx-auto p-4 sm:p-6 my-auto">
        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between text-xs font-bold text-gray-400 mb-2">
            <span className={currentStep >= 1 ? 'text-[#FF7A00]' : ''}>1. Gym Profile</span>
            <span className={currentStep >= 2 ? 'text-[#FF7A00]' : ''}>2. Membership Plans</span>
            <span className={currentStep >= 3 ? 'text-[#FF7A00]' : ''}>3. Payments</span>
            <span className={currentStep >= 4 ? 'text-[#FF7A00]' : ''}>4. First Member</span>
          </div>
          <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
            <div
              className="bg-[#FF7A00] h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / 4) * 100}%` }}
            />
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-10 shadow-subtle border border-gray-100 space-y-6">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 text-red-600 border border-red-200 text-xs font-semibold">
              {error}
            </div>
          )}

          {/* STEP 1: Gym Profile Information */}
          {currentStep === 1 && (
            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-xl font-extrabold text-[#171717]">Gym Profile & Details</h2>
                <p className="text-gray-500 text-xs mt-0.5">
                  Set up basic gym information and branding.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Gym Name *</label>
                  <input
                    type="text"
                    required
                    value={gymDetails.name}
                    onChange={(e) => setGymDetails({ ...gymDetails, name: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Member Code Prefix</label>
                  <input
                    type="text"
                    maxLength={4}
                    value={gymDetails.memberCodePrefix}
                    onChange={(e) =>
                      setGymDetails({
                        ...gymDetails,
                        memberCodePrefix: e.target.value.toUpperCase(),
                      })
                    }
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none uppercase font-mono"
                    placeholder="FG"
                  />
                  <span className="text-[10px] text-gray-400 mt-0.5 block">
                    e.g. FG produces FG-0001, FG-0002
                  </span>
                </div>
              </div>

              {/* Pre-Verified Contact Info (Auto-configured from registration so user is never asked again) */}
              <div className="bg-gradient-to-r from-emerald-50/70 to-teal-50/40 border border-emerald-200/80 rounded-2xl p-3.5 flex items-center justify-between gap-3 shadow-xs">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                    <CheckCircle2 className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-gray-900 text-xs truncate">
                        {gymDetails.phone || user?.phone || 'Phone Verified'}
                      </span>
                      <span className="px-1.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[10px] font-bold uppercase tracking-wider">
                        WhatsApp Verified
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-500 truncate flex items-center gap-1.5">
                      <span>{gymDetails.email || user?.email}</span>
                      <span className="text-gray-400">• Linked to Gym Profile</span>
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-100/70 px-2 py-1 rounded-lg shrink-0">
                  Auto-Configured
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Street Address</label>
                  <input
                    type="text"
                    placeholder="123 Fitness Ave"
                    value={gymDetails.street}
                    onChange={(e) => setGymDetails({ ...gymDetails, street: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">City</label>
                  <input
                    type="text"
                    placeholder="Mumbai"
                    value={gymDetails.city}
                    onChange={(e) => setGymDetails({ ...gymDetails, city: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">State</label>
                  <input
                    type="text"
                    placeholder="Maharashtra"
                    value={gymDetails.state}
                    onChange={(e) => setGymDetails({ ...gymDetails, state: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>
              </div>

              <div className="pt-4 flex justify-end">
                <Button
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => {
                    if (!gymDetails.name.trim() || !gymDetails.phone.trim()) {
                      setError('Gym name and phone number are required');
                      return;
                    }
                    setError('');
                    setCurrentStep(2);
                  }}
                >
                  Next: Membership Plans
                </Button>
              </div>
            </div>
          )}

          {/* STEP 2: Membership Plans */}
          {currentStep === 2 && (
            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-xl font-extrabold text-[#171717]">Select Initial Membership Plans</h2>
                <p className="text-gray-500 text-xs mt-0.5">
                  Select and set pricing for the membership durations you sell.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                {plans.map((p, idx) => (
                  <div
                    key={idx}
                    className={`p-4 rounded-2xl border transition-all flex items-center justify-between ${
                      p.enabled
                        ? 'bg-white border-[#FF7A00] shadow-sm'
                        : 'bg-gray-50 border-gray-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        checked={p.enabled}
                        onChange={() => handleTogglePlan(idx)}
                        className="w-4 h-4 rounded text-[#FF7A00] focus:ring-[#FF7A00]"
                      />
                      <div>
                        <span className="font-bold text-gray-900 block text-sm">{p.name}</span>
                        <span className="text-[11px] text-gray-400">
                          {p.duration} {p.durationUnit} duration
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-gray-700">₹</span>
                      <input
                        type="text"
                        inputMode="numeric"
                        disabled={!p.enabled}
                        value={p.price}
                        onChange={(e) => handleUpdatePlanPrice(idx, e.target.value.replace(/\D/g, ''))}
                        className="w-24 px-3 py-1.5 bg-gray-50 rounded-xl border border-gray-200 font-bold text-gray-900 text-sm outline-none focus:bg-white focus:border-[#FF7A00]"
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex items-center justify-between">
                <Button variant="secondary" size="md" onClick={() => setCurrentStep(1)}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => setCurrentStep(3)}
                >
                  Next: Payment Methods
                </Button>
              </div>
            </div>
          )}

          {/* STEP 3: Payment Preferences */}
          {currentStep === 3 && (
            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-xl font-extrabold text-[#171717]">Payment Preferences</h2>
                <p className="text-gray-500 text-xs mt-0.5">
                  Select payment methods your gym accepts from members.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2">
                {[
                  { id: 'cash', label: 'Cash Payments', desc: 'In-person cash desk' },
                  { id: 'upi', label: 'UPI / QR Codes', desc: 'GPay, PhonePe, Paytm' },
                  { id: 'card', label: 'Credit / Debit Cards', desc: 'POS card terminal' },
                  { id: 'bank_transfer', label: 'Bank Transfer / IMPS', desc: 'Direct account deposits' },
                ].map((item) => {
                  const isSelected = paymentMethods.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleTogglePaymentMethod(item.id)}
                      className={`p-4 rounded-2xl border cursor-pointer select-none transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'bg-[#FFF5EB] border-[#FF7A00] shadow-sm'
                          : 'bg-white border-gray-200 hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-bold text-gray-900">{item.label}</span>
                        {isSelected && <CheckCircle2 className="w-4 h-4 text-[#FF7A00]" />}
                      </div>
                      <p className="text-[11px] text-gray-500">{item.desc}</p>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 flex items-center justify-between">
                <Button variant="secondary" size="md" onClick={() => setCurrentStep(2)}>
                  Back
                </Button>
                <Button
                  variant="primary"
                  size="md"
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                  onClick={() => setCurrentStep(4)}
                >
                  Next: First Member
                </Button>
              </div>
            </div>
          )}

          {/* STEP 4: First Member (Optional / Skip) */}
          {currentStep === 4 && (
            <div className="space-y-4 text-xs">
              <div>
                <h2 className="text-xl font-extrabold text-[#171717]">Add Your First Member (Optional)</h2>
                <p className="text-gray-500 text-xs mt-0.5">
                  You can register a test or existing member now, or skip this step to enter your dashboard.
                </p>
              </div>

              <div className="space-y-3 pt-2">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">Member Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Rohan Joshi"
                    value={firstMember.name}
                    onChange={(e) => setFirstMember({ ...firstMember, name: e.target.value })}
                    className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Phone Number</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      placeholder="9876543210"
                      maxLength={10}
                      value={firstMember.phone}
                      onChange={(e) => setFirstMember({ ...firstMember, phone: e.target.value.replace(/\D/g, '').slice(0, 10) })}
                      className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold text-gray-700 mb-1">Email (Optional)</label>
                    <input
                      type="email"
                      placeholder="rohan@email.com"
                      value={firstMember.email}
                      onChange={(e) => setFirstMember({ ...firstMember, email: e.target.value })}
                      className="w-full px-3 py-2 bg-gray-50 rounded-xl border border-gray-200 focus:bg-white focus:border-[#FF7A00] outline-none"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-gray-100 flex items-center justify-between">
                <Button variant="secondary" size="md" onClick={() => setCurrentStep(3)}>
                  Back
                </Button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={handleFinishOnboarding}
                    className="text-xs font-semibold text-gray-500 hover:text-gray-900 px-3 py-2"
                  >
                    Skip for Now
                  </button>
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    isLoading={isSubmitting}
                    rightIcon={<CheckCircle2 className="w-4 h-4" />}
                    onClick={handleFinishOnboarding}
                  >
                    Finish Setup & Enter Gym
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-xs text-gray-400">
        FitCore SaaS • Multi-Tenant Gym Isolation System
      </footer>
    </div>
  );
};

export default OnboardingPage;
