import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';

export const TermsPage = () => {
  return (
    <div className="min-h-screen bg-[#F9FAFB] text-[#171717] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl border border-[#E5E7EB] shadow-sm p-6 sm:p-10 space-y-8">
        <div className="flex items-center justify-between border-b border-[#E5E7EB] pb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#FFF5EB] text-[#FF7A00] flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Terms of Service</h1>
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
            <h2 className="text-base font-bold text-[#171717]">1. Acceptance of Terms</h2>
            <p>
              By creating an account or accessing FitCore (&ldquo;Service&rdquo;), you agree to be bound by these Terms of Service and our{' '}
              <Link to="/privacy" className="text-[#FF7A00] font-semibold hover:underline">
                Privacy Policy
              </Link>
              . If you are registering on behalf of a gym or fitness business, you represent that you have the authority to bind that organization.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">2. Eligibility &amp; Age Requirement</h2>
            <p>
              You must be at least 18 years old (or the age of legal majority in your jurisdiction) to register a gym workspace or manage staff and member accounts on FitCore.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">3. Gym Owner Responsibilities &amp; Data Protection</h2>
            <p>
              You are responsible for safeguarding your login credentials, managing staff permissions, and ensuring that all gym member data you upload or collect complies with applicable privacy laws (such as GDPR, CCPA/CPRA, and India&apos;s DPDPA). For gym member records you manage in your workspace, you act as the <strong>Data Controller</strong> and FitCore acts as your <strong>Data Processor</strong>. You must obtain any required member consent before sending automated WhatsApp, SMS, or email notifications.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">4. Acceptable Use &amp; Non-Medical Disclaimer</h2>
            <p>
              Transactional notifications (such as OTP verification, staff credentials, and payment receipts) may be sent via email or WhatsApp. You agree not to use the Service for unlawful, fraudulent, or unsolicited bulk spam messaging. FitCore is a gym operations and billing tool—not a medical or healthcare service—and should not be used to store regulated medical records.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">5. Ownership &amp; Intellectual Property</h2>
            <p>
              FitCore retains all rights, title, and interest in the platform software, branding, and design. You retain full ownership of the gym business data and member records you enter into your workspace, and grant FitCore a limited license to host and process that data solely to provide the Service.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">6. Subscriptions, Payments &amp; Termination</h2>
            <p>
              SaaS subscriptions are billed according to your selected plan and are non-refundable except where required by mandatory local law. FitCore is not a party to financial transactions or membership fee disputes between your gym and your gym members. You may cancel or request account deletion at any time; we may suspend or terminate accounts that violate these Terms.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">7. Limitation of Liability &amp; Indemnification</h2>
            <p>
              To the maximum extent permitted by applicable law, FitCore is provided &ldquo;as is&rdquo; without warranties of any kind, and FitCore&apos;s total liability is limited to the subscription fees paid by you in the twelve (12) months preceding the claim. You agree to indemnify FitCore against third-party claims arising from your gym&apos;s operations, member disputes, or unauthorized messaging.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-base font-bold text-[#171717]">8. Updates &amp; Governing Law</h2>
            <p>
              We may update these Terms from time to time by posting a revised version and effective date on this page; continued use of the Service after updates constitutes acceptance. These Terms are governed by the laws applicable to FitCore&apos;s operating jurisdiction, without prejudice to mandatory consumer protection laws in your country of residence.
            </p>
          </section>
        </div>

        <div className="pt-6 border-t border-[#E5E7EB] flex flex-wrap items-center justify-between gap-4 text-xs text-[#6B7280]">
          <span>Legal &amp; Support Inquiries: support@fitcore.app</span>
          <div className="flex items-center gap-4">
            <Link to="/privacy" className="font-semibold text-[#171717] hover:text-[#FF7A00]">
              Privacy Policy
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

export default TermsPage;
