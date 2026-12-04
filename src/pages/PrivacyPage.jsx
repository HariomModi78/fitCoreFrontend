import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Lock } from 'lucide-react';

export const PrivacyPage = () => {
  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#171717] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E5E7EB] shadow-sm p-6 sm:p-10 space-y-8">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Privacy Policy</h1>
              <p className="text-xs text-[#6B7280] mt-0.5">Effective Date: December 1, 2026 &bull; Version 2026-12-01</p>
            </div>
          </div>
          <Link
            to="/register"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B7280] hover:text-[#171717] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
        </div>

        <div className="space-y-6 text-sm leading-relaxed text-[#374151]">
          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">1. Information We Collect &amp; Legal Basis</h2>
            <p>
              When you register or use FitCore, we collect account details you provide directly—such as your name, email address, mobile number, gym name, encrypted password, and consent timestamps—along with operational data you enter to manage your gym. We process this data based on contract performance, your explicit consent, security/legitimate interests, and legal compliance.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">2. How We Use Your Data</h2>
            <p>
              We process your data strictly to provide and secure the Service: authenticating users, sending transactional OTPs and staff onboarding credentials, generating membership receipts, processing SaaS billing, and maintaining audit logs. Promotional communications are only sent if you explicitly opt in, and you may opt out at any time.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">3. Role as Data Processor for Gym Member Records</h2>
            <p>
              For member profiles, attendance, and payment records entered by a gym owner or staff, FitCore processes such data solely on behalf of the respective gym (the Data Controller). Gym members seeking to access, correct, or delete their gym-level records should contact their gym directly.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">4. Cookies &amp; Session Storage</h2>
            <p>
              FitCore uses strictly necessary authentication cookies and browser storage to keep you signed in securely and remember your active gym workspace. We do not sell or share your personal information for cross-context behavioral advertising.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">5. Third-Party Service Providers</h2>
            <p>
              To deliver core functionality, data may be processed by trusted infrastructure partners such as cloud database/hosting providers, payment gateways (e.g., Razorpay), email delivery services, and WhatsApp messaging gateways, each bound by confidentiality and data-protection obligations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">6. International Transfers, Security &amp; Retention</h2>
            <p>
              Your data may be stored and processed on servers located outside your country of residence using industry-standard encryption in transit and at rest. We retain account data only as long as your workspace is active or as required by applicable tax, accounting, and legal obligations.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">7. Your Global Privacy Rights</h2>
            <p>
              Depending on your jurisdiction (including GDPR in the EU/UK, CCPA/CPRA in California, and DPDPA in India), you have the right to access, correct, export, or request deletion of your personal data, restrict or object to certain processing, and withdraw optional marketing consent at any time.
            </p>
          </section>
        </div>

        <div className="pt-6 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B7280]">
          <span>Privacy &amp; Data Deletion Requests: privacy@fitcore.app</span>
          <div className="flex items-center gap-4">
            <Link to="/terms" className="font-semibold text-[#171717] hover:text-[#FF7A00]">
              Terms of Service
            </Link>
            <Link to="/login" className="font-semibold text-[#171717] hover:text-[#FF7A00]">
              Sign In
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PrivacyPage;
