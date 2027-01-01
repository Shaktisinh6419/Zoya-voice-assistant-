import React from 'react';
import {
  ArrowLeft,
  RotateCcw,
  ShieldCheck,
  FileText,
  Cookie,
  Mail,
  CheckCircle2,
  XCircle,
  Clock,
} from 'lucide-react';

interface RefundPolicyPageProps {
  onBack: () => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenTerms?: () => void;
  onOpenCookiesPolicy?: () => void;
}

const OWNER_NAME = 'Shaktisinh Padhiyar';
const SUPPORT_EMAIL = 'shaktisinhpadhiyar771@gmail.com';
const LAST_UPDATED = 'January 1, 2027';

export const RefundPolicyPage: React.FC<RefundPolicyPageProps> = ({
  onBack,
  onOpenPrivacyPolicy,
  onOpenTerms,
  onOpenCookiesPolicy,
}) => {
  return (
    <div className="fixed inset-0 w-full h-full bg-[#070913] text-white overflow-y-auto overscroll-contain font-sans">
      {/* Subtle Ambient Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full bg-emerald-600/10 blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 w-[450px] h-[450px] rounded-full bg-cyan-600/10 blur-[140px]" />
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
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/15 border border-emerald-400/30 flex items-center justify-center shrink-0">
              <RotateCcw className="w-6 h-6 text-emerald-300" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Refund Policy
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
            <section aria-labelledby="rp-summary" className="space-y-2">
              <h2 id="rp-summary" className="text-base font-bold text-white">
                1. Core Refund Rule
              </h2>
              <p>
                For any paid plan, subscription, or digital purchase on{' '}
                <strong>Zoya AI Assistant</strong>, a refund will be granted{' '}
                <strong className="text-emerald-200">
                  only if the application is not working properly
                </strong>{' '}
                due to a verified technical failure or service outage on our side that we are
                unable to fix.
              </p>
              <p className="text-xs text-white/65">
                (ગુજરાતીમાં: એપ્લિકેશન અમારી ટેકનિકલ ખામીને કારણે વર્ક ના કરતી હોય તો જ રિફંડ
                મળશે.)
              </p>
            </section>

            <section aria-labelledby="rp-eligible" className="space-y-2">
              <h2 id="rp-eligible" className="text-base font-bold text-white flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>2. When You Are Eligible for a Refund</span>
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>
                  The core Zoya AI Assistant service fails to operate due to a verified server-side
                  bug, outage, or malfunction on our end and remains unresolved after review.
                </li>
                <li>
                  A payment was debited for a failed transaction where paid access was never
                  activated or was mistakenly charged more than once (verified against payment
                  records).
                </li>
              </ul>
            </section>

            <section aria-labelledby="rp-not-eligible" className="space-y-2">
              <h2 id="rp-not-eligible" className="text-base font-bold text-white flex items-center gap-2">
                <XCircle className="w-4 h-4 text-rose-300 shrink-0" />
                <span>3. When Refunds Are Not Issued</span>
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>Change of mind or no longer wishing to use the service while it is working normally.</li>
                <li>Partial or unused subscription periods when the application is functioning as expected.</li>
                <li>
                  Issues caused by your own device, outdated browser, poor internet connection, or
                  denied microphone/camera permissions.
                </li>
                <li>
                  Accounts suspended or blocked due to a violation of our{' '}
                  {onOpenTerms ? (
                    <button
                      type="button"
                      onClick={onOpenTerms}
                      className="text-purple-300 hover:text-purple-200 underline underline-offset-2 font-medium cursor-pointer"
                    >
                      Terms &amp; Conditions
                    </button>
                  ) : (
                    'Terms & Conditions'
                  )}
                  .
                </li>
              </ul>
            </section>

            <section aria-labelledby="rp-how" className="space-y-2">
              <h2 id="rp-how" className="text-base font-bold text-white flex items-center gap-2">
                <Mail className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>4. How to Request a Refund</span>
              </h2>
              <p>
                If the application is not working after a paid purchase, please email us at{' '}
                <a
                  href={`mailto:${SUPPORT_EMAIL}?subject=Refund%20Request%20-%20Zoya%20AI`}
                  className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 font-medium"
                >
                  {SUPPORT_EMAIL}
                </a>{' '}
                with:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>Your registered account email address.</li>
                <li>Payment / Transaction ID and date of payment.</li>
                <li>A brief description (and screenshot, if possible) showing how the app is not working.</li>
              </ul>
            </section>

            <section aria-labelledby="rp-timeline" className="space-y-2">
              <h2 id="rp-timeline" className="text-base font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                <span>5. Review &amp; Processing Time</span>
              </h2>
              <p>
                We will review your report and test/verify the issue. If the issue is confirmed and
                eligible under this policy, the approved refund will be initiated to your original
                payment method. Depending on your bank or payment gateway, it typically takes{' '}
                <strong>5–7 business days</strong> for the amount to reflect.
              </p>
            </section>

            <section aria-labelledby="rp-contact" className="space-y-2">
              <h2 id="rp-contact" className="text-base font-bold text-white">
                6. Contact Details
              </h2>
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
                  <Mail className="w-3.5 h-3.5 text-emerald-300" />
                  <span className="text-white/55">Support Email:</span>{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 font-medium"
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
            {onOpenTerms && (
              <button
                type="button"
                onClick={onOpenTerms}
                className="inline-flex items-center gap-1 text-purple-300 hover:text-purple-200 underline underline-offset-2 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Terms &amp; Conditions</span>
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
            <button
              type="button"
              onClick={onBack}
              className="text-emerald-300 hover:text-emerald-200 underline underline-offset-2 cursor-pointer"
            >
              Return to Zoya AI Assistant
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
