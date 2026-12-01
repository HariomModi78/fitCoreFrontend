import React from 'react';
import { Link } from 'react-router-dom';
import { Users, Calendar, BarChart3 } from 'lucide-react';
import { FitCoreLogoIcon } from '../layout/Sidebar';

export const AuthBrandingPanel = () => {
  return (
    <div className="relative lg:w-[42%] xl:w-[40%] bg-[#0B101B] text-white flex flex-col justify-between p-7 sm:p-10 lg:p-12 overflow-hidden shrink-0">
      {/* Blended Gym Interior Background Image */}
      <img
        src="/images/gym-register-bg.jpg"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 w-full h-full object-cover opacity-35 mix-blend-luminosity pointer-events-none select-none"
        onError={(e) => {
          e.currentTarget.style.display = 'none';
        }}
      />
      {/* Deep Navy & Warm Orange Ambient Gradient Overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(115deg, rgba(11,16,27,0.97) 0%, rgba(11,16,27,0.86) 58%, rgba(11,16,27,0.68) 100%)',
        }}
      />
      <div
        className="absolute -bottom-24 -right-12 w-72 h-72 rounded-full pointer-events-none opacity-35 blur-3xl"
        style={{ background: 'radial-gradient(circle, #FF7A00 0%, transparent 70%)' }}
      />

      {/* Top Logo */}
      <div className="relative z-10">
        <Link to="/" className="inline-flex items-center gap-3 group">
          <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center shrink-0 group-hover:border-[#FF7A00]/50 transition-colors">
            <FitCoreLogoIcon className="w-6 h-6 text-[#FF7A00]" />
          </div>
          <div>
            <span className="text-xl font-extrabold tracking-tight text-white block leading-tight">
              Fit<span className="text-[#FF7A00]"> Core</span>
            </span>
            <span className="text-[10px] text-gray-400 font-semibold tracking-wider uppercase block mt-0.5">
              Stronger Together
            </span>
          </div>
        </Link>
      </div>

      {/* Center Hero Headline & Feature Highlights */}
      <div className="relative z-10 my-10 lg:my-0 space-y-7 max-w-md">
        <div className="space-y-3">
          <h1 className="text-3xl sm:text-4xl xl:text-[42px] font-extrabold leading-[1.15] tracking-tight text-white">
            Manage Your Gym
            <br />
            The <span className="text-[#FF7A00]">Smarter Way</span>
          </h1>
          <p className="text-xs sm:text-sm text-gray-300/90 leading-relaxed">
            A powerful, multi-tenant gym management platform for gym owners, trainers, and members.
          </p>
        </div>

        {/* 3 Feature Highlights */}
        <div className="space-y-4 pt-2 border-t border-white/10">
          <div className="flex items-center gap-3.5 pt-2">
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-[#FF7A00]/30 flex items-center justify-center text-[#FF7A00] shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white leading-snug">Multi-Tenant Platform</h3>
              <p className="text-xs text-gray-400">Manage multiple gyms securely</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-[#FF7A00]/30 flex items-center justify-center text-[#FF7A00] shrink-0">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white leading-snug">Automated Operations</h3>
              <p className="text-xs text-gray-400">Memberships, payments &amp; reminders</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-white/[0.06] border border-[#FF7A00]/30 flex items-center justify-center text-[#FF7A00] shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white leading-snug">Grow Your Business</h3>
              <p className="text-xs text-gray-400">Reports, insights &amp; member analytics</p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Subtle Carousel Indicator */}
      <div className="relative z-10 hidden lg:flex items-center gap-2">
        <span className="w-5 h-1.5 rounded-full bg-[#FF7A00]" />
        <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
        <span className="w-1.5 h-1.5 rounded-full bg-white/30" />
      </div>
    </div>
  );
};

export default AuthBrandingPanel;
