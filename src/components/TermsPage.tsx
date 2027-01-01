import React from 'react';
import {
  ArrowLeft,
  FileText,
  Mail,
  ShieldCheck,
  Scale,
  AlertTriangle,
  UserCheck,
  Ban,
  Sparkles,
  CreditCard,
  Copyright,
  Cookie,
  RotateCcw,
} from 'lucide-react';

interface TermsPageProps {
  onBack: () => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenCookiesPolicy?: () => void;
  onOpenRefundPolicy?: () => void;
}

const OWNER_NAME = 'Shaktisinh Padhiyar';
const SUPPORT_EMAIL = 'shaktisinhpadhiyar771@gmail.com';
const LAST_UPDATED = 'January 1, 2027';

export const TermsPage: React.FC<TermsPageProps> = ({
  onBack,
  onOpenPrivacyPolicy,
  onOpenCookiesPolicy,
  onOpenRefundPolicy,
}) => {
  return (
    <div className="fixed inset-0 w-full h-full bg-[#070913] text-white overflow-y-auto overscroll-contain font-sans">
      {/* Subtle Ambient Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full bg-purple-600/12 blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 w-[450px] h-[450px] rounded-full bg-indigo-600/10 blur-[140px]" />
      </div>

      <div className="relative z-10 w-full max-w-3xl mx-auto px-5 py-8 md:py-12">
        {/* Header */}
        <header className="mb-8">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center space-x-2 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-semibold text-white/85 hover:text-white transition-colors cursor-pointer mb-6"
            aria-label="Back to Zoya AI Assistant"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Zoya</span>
          </button>

          <div className="flex items-start space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-purple-500/15 border border-purple-400/30 flex items-center justify-center shrink-0">
              <FileText className="w-6 h-6 text-purple-300" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Terms &amp; Conditions
              </h1>
              <p className="text-xs text-white/60 mt-1">
                Zoya AI Assistant • Operated by {OWNER_NAME} • Last updated: {LAST_UPDATED}
              </p>
            </div>
          </div>
        </header>

        {/* Body */}
        <main>
          <article className="rounded-3xl bg-[#0c1229]/90 border border-white/10 p-6 md:p-8 space-y-7 text-sm text-white/80 leading-relaxed shadow-2xl backdrop-blur-xl">
            <section aria-labelledby="tc-acceptance" className="space-y-2">
              <h2 id="tc-acceptance" className="text-base font-bold text-white">
                1. Acceptance of Terms
              </h2>
              <p>
                By accessing, registering for, or using <strong>Zoya AI Assistant</strong>{' '}
                (&ldquo;Zoya&rdquo;, &ldquo;the Service&rdquo;), operated by{' '}
                <strong>{OWNER_NAME}</strong>, you agree to be bound by these Terms &amp;
                Conditions and our{' '}
                {onOpenPrivacyPolicy ? (
                  <button
                    type="button"
                    onClick={onOpenPrivacyPolicy}
                    className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 font-medium cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                ) : (
                  <a
                    href="/privacy-policy"
                    className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 font-medium"
                  >
                    Privacy Policy
                  </a>
                )}
                . If you do not agree with any part of these terms, please stop using the Service.
              </p>
            </section>

            <section aria-labelledby="tc-accounts" className="space-y-2">
              <h2 id="tc-accounts" className="text-base font-bold text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>2. Eligibility &amp; User Accounts</span>
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>
                  You must be at least 18 years old, or have verifiable permission from a parent or
                  legal guardian, to create an account and use Zoya.
                </li>
                <li>
                  You may only sign in using your own Google account or registered credentials.
                  Sharing accounts or accessing another person&rsquo;s account is prohibited.
                </li>
                <li>
                  You are responsible for keeping your password, device, and App Lock PIN secure,
                  and for all activity that occurs under your account.
                </li>
              </ul>
            </section>

            <section aria-labelledby="tc-use" className="space-y-2">
              <h2 id="tc-use" className="text-base font-bold text-white flex items-center gap-2">
                <Ban className="w-4 h-4 text-rose-300 shrink-0" />
                <span>3. Acceptable Use</span>
              </h2>
              <p>You agree not to use Zoya AI Assistant to:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>Violate any applicable Indian or international law or regulation.</li>
                <li>Generate, share, or promote unlawful, harmful, abusive, hateful, or fraudulent content.</li>
                <li>Attempt to bypass authentication, Face ID verification, admin access controls, or rate limits.</li>
                <li>Reverse-engineer, disrupt, overload, or exploit the application or its servers.</li>
              </ul>
            </section>

            <section aria-labelledby="tc-ai" className="space-y-2">
              <h2 id="tc-ai" className="text-base font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-pink-300 shrink-0" />
                <span>4. AI-Generated Responses &amp; Tool Actions</span>
              </h2>
              <p>
                Zoya provides real-time AI-generated voice and text responses for general
                assistance, productivity, and entertainment. AI outputs may occasionally be
                inaccurate, incomplete, or unexpected.
              </p>
              <p className="font-medium text-white/90">
                Always verify medical, legal, financial, safety, or other critical decisions
                independently with a qualified professional.
              </p>
              <p>
                Certain assistant commands may open external third-party websites or search results
                in your browser. We do not control or endorse the content or privacy practices of
                external websites.
              </p>
            </section>

            <section aria-labelledby="tc-ip" className="space-y-2">
              <h2 id="tc-ip" className="text-base font-bold text-white flex items-center gap-2">
                <Copyright className="w-4 h-4 text-purple-300 shrink-0" />
                <span>5. Intellectual Property</span>
              </h2>
              <p>
                The Zoya AI Assistant name, interface design, custom graphics, and application
                source code are owned by <strong>{OWNER_NAME}</strong> or their respective
                licensors. You may not copy, resell, redistribute, or rebrand the Service without
                prior written permission.
              </p>
            </section>

            <section aria-labelledby="tc-payments" className="space-y-2">
              <h2 id="tc-payments" className="text-base font-bold text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-amber-300 shrink-0" />
                <span>6. Free Usage, Ads, Subscriptions &amp; Refunds</span>
              </h2>
              <p>
                Free access to Zoya may include usage limits, promotional banners, or third-party
                advertisements. If paid plans or subscriptions are offered, pricing and billing
                terms will be displayed before purchase, and refund requests will be reviewed in
                accordance with our{' '}
                {onOpenRefundPolicy ? (
                  <button
                    type="button"
                    onClick={onOpenRefundPolicy}
                    className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 font-medium cursor-pointer"
                  >
                    Refund Policy
                  </button>
                ) : (
                  <a
                    href="/refund-policy"
                    className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 font-medium"
                  >
                    Refund Policy
                  </a>
                )}
                .
              </p>
            </section>

            <section aria-labelledby="tc-liability" className="space-y-2">
              <h2 id="tc-liability" className="text-base font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-orange-300 shrink-0" />
                <span>7. Disclaimer &amp; Limitation of Liability</span>
              </h2>
              <p>
                The Service is provided on an &ldquo;as is&rdquo; and &ldquo;as available&rdquo;
                basis without warranties of any kind, including uninterrupted availability,
                accuracy, or fitness for a particular purpose. To the fullest extent permitted by
                law, <strong>{OWNER_NAME}</strong> shall not be liable for any indirect,
                incidental, or consequential damages arising from your use of or inability to use
                the Service.
              </p>
            </section>

            <section aria-labelledby="tc-termination" className="space-y-2">
              <h2 id="tc-termination" className="text-base font-bold text-white">
                8. Service Updates &amp; Account Termination
              </h2>
              <p>
                We may modify, pause, or discontinue features, voice models, or usage limits at
                any time. Accounts that violate these Terms or pose a security risk may be
                suspended or permanently blocked. You may stop using the Service and request
                account deletion at any time.
              </p>
            </section>

            <section aria-labelledby="tc-law" className="space-y-2">
              <h2 id="tc-law" className="text-base font-bold text-white flex items-center gap-2">
                <Scale className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>9. Governing Law</span>
              </h2>
              <p>
                These Terms &amp; Conditions are governed by and construed in accordance with the
                laws of <strong>India</strong>. Any disputes arising from these Terms or your use
                of Zoya AI Assistant shall be subject to the jurisdiction of the competent courts
                in India.
              </p>
            </section>

            <section aria-labelledby="tc-contact" className="space-y-2">
              <h2 id="tc-contact" className="text-base font-bold text-white">
                10. Changes &amp; Contact Information
              </h2>
              <p>
                We may update these Terms from time to time. Continued use of the Service after
                changes are posted indicates your acceptance of the updated Terms.
              </p>
              <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-1.5 text-xs md:text-sm">
                <p>
                  <span className="text-white/55">Service Name:</span>{' '}
                  <strong className="text-white">Zoya AI Assistant</strong>
                </p>
                <p>
                  <span className="text-white/55">Operator:</span>{' '}
                  <strong className="text-white">{OWNER_NAME}</strong>
                </p>
                <p className="flex items-center gap-1.5 flex-wrap">
                  <Mail className="w-3.5 h-3.5 text-purple-300" />
                  <span className="text-white/55">Support Email:</span>{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="text-purple-300 hover:text-purple-200 underline underline-offset-2 font-medium"
                  >
                    {SUPPORT_EMAIL}
                  </a>
                </p>
                <p>
                  <span className="text-white/55">Location:</span>{' '}
                  <strong className="text-white">Ahmedabad, Gujarat, India - 380006</strong>
                </p>
              </div>
            </section>
          </article>
        </main>

        {/* Footer */}
        <footer className="mt-8 pb-8 text-center text-xs text-white/50 space-y-3">
          <p>
            © {new Date().getFullYear()} Zoya AI Assistant • {OWNER_NAME}
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            {onOpenPrivacyPolicy && (
              <button
                type="button"
                onClick={onOpenPrivacyPolicy}
                className="inline-flex items-center gap-1 text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Privacy Policy</span>
              </button>
            )}
            {onOpenCookiesPolicy && (
              <button
                type="button"
                onClick={onOpenCookiesPolicy}
                className="inline-flex items-center gap-1 text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
              >
                <Cookie className="w-3.5 h-3.5" />
                <span>Cookies Policy</span>
              </button>
            )}
            {onOpenRefundPolicy && (
              <button
                type="button"
                onClick={onOpenRefundPolicy}
                className="inline-flex items-center gap-1 text-emerald-300 hover:text-emerald-200 underline underline-offset-2 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Refund Policy</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBack}
              className="text-purple-300 hover:text-purple-200 underline underline-offset-2 cursor-pointer"
            >
              Return to Zoya AI Assistant
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
