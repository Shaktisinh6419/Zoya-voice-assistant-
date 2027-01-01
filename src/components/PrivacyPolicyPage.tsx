import React from 'react';
import { ArrowLeft, ShieldCheck, Mail, UserCheck, Lock, Mic, Database, Cookie, Trash2, AlertCircle, FileText, RotateCcw } from 'lucide-react';

interface PrivacyPolicyPageProps {
  onBack: () => void;
  onOpenTerms?: () => void;
  onOpenCookiesPolicy?: () => void;
  onOpenRefundPolicy?: () => void;
}

const OWNER_NAME = 'Shaktisinh Padhiyar';
const SUPPORT_EMAIL = 'shaktisinhpadhiyar771@gmail.com';
const LAST_UPDATED = 'January 1, 2027';

export const PrivacyPolicyPage: React.FC<PrivacyPolicyPageProps> = ({
  onBack,
  onOpenTerms,
  onOpenCookiesPolicy,
  onOpenRefundPolicy,
}) => {
  return (
    <div className="fixed inset-0 w-full h-full bg-[#070913] text-white overflow-y-auto overscroll-contain font-sans">
      {/* Subtle Ambient Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full bg-cyan-600/10 blur-[140px]" />
        <div className="absolute bottom-0 right-1/4 w-[450px] h-[450px] rounded-full bg-purple-600/10 blur-[140px]" />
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
            <div className="w-11 h-11 rounded-2xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6 text-cyan-300" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Privacy Policy
              </h1>
              <p className="text-xs text-white/60 mt-1">
                Zoya AI Assistant • Operated by {OWNER_NAME} • Last updated: {LAST_UPDATED}
              </p>
            </div>
          </div>
        </header>

        {/* Policy Body */}
        <main>
          <article className="rounded-3xl bg-[#0c1229]/90 border border-white/10 p-6 md:p-8 space-y-7 text-sm text-white/80 leading-relaxed shadow-2xl backdrop-blur-xl">
            <section aria-labelledby="pp-overview" className="space-y-2">
              <h2 id="pp-overview" className="text-base font-bold text-white">
                1. Overview &amp; Who We Are
              </h2>
              <p>
                This Privacy Policy explains how <strong>Zoya AI Assistant</strong> (&ldquo;Zoya&rdquo;,
                &ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;), operated by{' '}
                <strong>{OWNER_NAME}</strong>, collects, uses, stores, and protects your personal
                information when you use our web application and voice assistant services.
              </p>
              <p>
                For any privacy questions, data requests, or complaints, you can contact us directly at{' '}
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 font-medium"
                >
                  {SUPPORT_EMAIL}
                </a>
                .
              </p>
            </section>

            <section aria-labelledby="pp-collect" className="space-y-2.5">
              <h2 id="pp-collect" className="text-base font-bold text-white flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>2. Information We Collect</span>
              </h2>
              <ul className="list-disc pl-5 space-y-2 text-white/75">
                <li>
                  <strong>Google Account Data:</strong> If you sign in with Google (via Firebase
                  Authentication), we receive your display name, email address, unique user ID, and
                  profile photo URL.
                </li>
                <li>
                  <strong>Email / Phone Sign-Up Data:</strong> If you create an account using the
                  email/phone form, we store your full name, email address or phone number, and a
                  cryptographically hashed password on our application server.
                </li>
                <li>
                  <strong>Optional Face ID Biometric Data:</strong> Only if you choose to enroll in
                  Face ID during sign-up, your camera captures mathematical facial feature vectors
                  (hash &amp; histogram) solely to verify future Face Login attempts. Raw camera
                  photos are not stored on our server.
                </li>
                <li>
                  <strong>Usage &amp; Account Metadata:</strong> Basic account status, plan tier,
                  sign-in timestamps, and voice session counts used to operate the app and
                  administrative reporting.
                </li>
              </ul>
            </section>

            <section aria-labelledby="pp-voice" className="space-y-2">
              <h2 id="pp-voice" className="text-base font-bold text-white flex items-center gap-2">
                <Mic className="w-4 h-4 text-pink-300 shrink-0" />
                <span>3. Voice &amp; Microphone Data</span>
              </h2>
              <p>
                Zoya accesses your microphone only when you actively start a live voice session and
                grant browser permission. While connected, your spoken audio is streamed over an
                encrypted connection to our server and forwarded to our third-party AI voice service
                provider solely to generate real-time spoken responses and execute requested actions
                (such as opening a website, running a web search, setting a timer, or changing the
                visual theme).
              </p>
              <p>
                Microphone streaming stops as soon as you mute your microphone or disconnect the
                live session. We do not permanently store raw live audio recordings on our server.
              </p>
            </section>

            <section aria-labelledby="pp-use" className="space-y-2">
              <h2 id="pp-use" className="text-base font-bold text-white">
                4. How We Use Your Information
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>Authenticate your identity and keep your account secure.</li>
                <li>Deliver real-time voice conversations and assistant tool actions.</li>
                <li>Save your preferences such as voice selection, language, theme, and alerts.</li>
                <li>Prevent abuse, fraud, and unauthorized access.</li>
                <li>Respond to support, refund, or data deletion requests sent to our contact email.</li>
              </ul>
              <p className="font-medium text-white/90">
                We do not sell your personal information to third parties.
              </p>
            </section>

            <section aria-labelledby="pp-storage" className="space-y-2">
              <h2 id="pp-storage" className="text-base font-bold text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-purple-300 shrink-0" />
                <span>5. Data Storage, Third-Party Services &amp; Security</span>
              </h2>
              <p>Your information may be processed by the following service providers:</p>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>
                  <strong>Google Firebase (Authentication &amp; Cloud Firestore):</strong> Manages
                  Google Sign-In and stores Google user profiles under access-controlled security rules.
                </li>
                <li>
                  <strong>Application Backend Server:</strong> Hosts account records for email/phone
                  and Face ID authentication and proxies live voice sessions securely.
                </li>
                <li>
                  <strong>AI Voice Processing Service:</strong> Processes active live voice/text
                  turns to return spoken AI responses.
                </li>
                <li>
                  <strong>Local Browser Storage:</strong> Stores UI preferences (language, theme,
                  animation level, sound settings, App Lock preference/PIN) and active session state
                  directly in your browser.
                </li>
              </ul>
            </section>

            <section aria-labelledby="pp-cookies" className="space-y-2">
              <h2 id="pp-cookies" className="text-base font-bold text-white flex items-center gap-2">
                <Cookie className="w-4 h-4 text-amber-300 shrink-0" />
                <span>6. Cookies, Local Storage &amp; Future Advertising</span>
              </h2>
              <p>
                We use essential browser storage and authentication cookies required to keep you
                signed in and preserve your app preferences. If third-party advertising services
                (such as Google AdSense or AdMob) or analytics tools are enabled in the future,
                those partners may use cookies or device identifiers in accordance with their own
                privacy policies and applicable consent requirements.
              </p>
            </section>

            <section aria-labelledby="pp-rights" className="space-y-2">
              <h2 id="pp-rights" className="text-base font-bold text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-300 shrink-0" />
                <span>7. Data Retention, Your Rights &amp; Account Deletion</span>
              </h2>
              <p>
                We retain your account information only for as long as your account remains active
                or as needed to provide the service and comply with applicable law. Under applicable
                privacy laws, including India&rsquo;s Digital Personal Data Protection (DPDP) Act,
                you have the right to:
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>Request access to a summary of the personal data we hold about you.</li>
                <li>Request correction or updating of inaccurate personal information.</li>
                <li>Withdraw your consent for optional features (such as Face ID or microphone access).</li>
                <li>
                  Request permanent deletion of your account and associated profile/biometric data by
                  emailing{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}?subject=Account%20Deletion%20Request%20-%20Zoya%20AI`}
                    className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
                  >
                    {SUPPORT_EMAIL}
                  </a>{' '}
                  from your registered email address.
                </li>
              </ul>
            </section>

            <section aria-labelledby="pp-children" className="space-y-2">
              <h2 id="pp-children" className="text-base font-bold text-white flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-indigo-300 shrink-0" />
                <span>8. Children&rsquo;s Privacy</span>
              </h2>
              <p>
                Zoya AI Assistant is not intended for children under 18 years of age without
                verifiable parental or guardian consent. If you believe a child has submitted
                personal information to us without consent, please email us so we can promptly
                remove the data.
              </p>
            </section>

            <section aria-labelledby="pp-grievance" className="space-y-2">
              <h2 id="pp-grievance" className="text-base font-bold text-white flex items-center gap-2">
                <Lock className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>9. Grievance Officer &amp; Contact Details</span>
              </h2>
              <p>
                For any questions, privacy complaints, consent withdrawal, or data-rights requests,
                please contact our designated Grievance Officer / App Operator:
              </p>
              <div className="rounded-2xl bg-black/30 border border-white/10 p-4 space-y-1.5 text-xs md:text-sm">
                <p>
                  <span className="text-white/55">Service Name:</span>{' '}
                  <strong className="text-white">Zoya AI Assistant</strong>
                </p>
                <p>
                  <span className="text-white/55">Operator / Grievance Officer:</span>{' '}
                  <strong className="text-white">{OWNER_NAME}</strong>
                </p>
                <p className="flex items-center gap-1.5 flex-wrap">
                  <Mail className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="text-white/55">Support Email:</span>{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 font-medium"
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

            <section aria-labelledby="pp-changes" className="space-y-2">
              <h2 id="pp-changes" className="text-base font-bold text-white">
                10. Changes to This Policy
              </h2>
              <p>
                We may update this Privacy Policy from time to time to reflect changes in features,
                legal requirements, or service providers. Any changes will be posted on this page
                with an updated &ldquo;Last updated&rdquo; date.
              </p>
            </section>
          </article>
        </main>

        {/* Footer */}
        <footer className="mt-8 pb-8 text-center text-xs text-white/50 space-y-3">
          <p>
            © {new Date().getFullYear()} Zoya AI Assistant • {OWNER_NAME}
          </p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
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
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 cursor-pointer"
            >
              Return to Zoya AI Assistant
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
