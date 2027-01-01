import React, { useEffect } from 'react';
import { X, ShieldCheck, FileText } from 'lucide-react';

export type LegalDocType = 'privacy' | 'terms';

interface LegalModalProps {
  docType: LegalDocType | null;
  onClose: () => void;
  onSwitchDoc: (doc: LegalDocType) => void;
  onOpenFullPrivacy?: () => void;
  onOpenFullTerms?: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({
  docType,
  onClose,
  onSwitchDoc,
  onOpenFullPrivacy,
  onOpenFullTerms,
}) => {
  useEffect(() => {
    if (!docType) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [docType, onClose]);

  if (!docType) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
    >
      <div className="w-full max-w-lg max-h-[85vh] rounded-3xl bg-[#0c1229] border border-white/15 shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 shrink-0">
          <div className="flex items-center space-x-2.5">
            {docType === 'privacy' ? (
              <ShieldCheck className="w-5 h-5 text-cyan-400" />
            ) : (
              <FileText className="w-5 h-5 text-purple-400" />
            )}
            <h2 id="legal-modal-title" className="text-base font-bold text-white">
              {docType === 'privacy' ? 'Privacy Policy' : 'Terms & Conditions'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Switcher Tabs */}
        <div className="px-5 pt-3 shrink-0">
          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-black/30 border border-white/10">
            <button
              type="button"
              onClick={() => onSwitchDoc('privacy')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                docType === 'privacy'
                  ? 'bg-cyan-600/30 text-cyan-200 border border-cyan-500/40'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => onSwitchDoc('terms')}
              className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                docType === 'terms'
                  ? 'bg-purple-600/30 text-purple-200 border border-purple-500/40'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              Terms & Conditions
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4 text-xs text-white/75 leading-relaxed">
          {docType === 'privacy' ? (
            <>
              <p className="text-white/50 text-[11px]">
                Last updated: January 1, 2027 • Zoya AI Assistant
              </p>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">1. Information We Collect</h3>
                <p>
                  When you sign in with Google or create an account using email, we collect
                  basic profile details such as your name, email address, and profile photo URL.
                  If you opt in to Face ID login, biometric visual features are processed to
                  verify your identity on sign-in.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">2. Voice & Microphone Data</h3>
                <p>
                  Zoya AI Assistant requires microphone permission only while an active live
                  voice session is running. Audio streams are sent securely to the AI voice
                  service solely to generate real-time spoken responses.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">3. How We Use Your Data</h3>
                <p>
                  Your data is used to authenticate your account, personalize your voice
                  assistant settings (language, theme, preferred voice), maintain security,
                  and prevent unauthorized access. We do not sell your personal information.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">4. Storage & Local Preferences</h3>
                <p>
                  Account profile data may be stored securely in Firebase Firestore and
                  application servers. UI preferences such as app lock PIN settings, theme,
                  and language are stored locally in your browser storage.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">5. Cookies, Analytics & Ads</h3>
                <p>
                  Essential cookies and browser storage are used to keep your session secure.
                  If advertising services (such as Google AdSense or AdMob) are enabled in the
                  future, third-party vendors may use cookies to serve relevant ads in
                  accordance with their respective privacy policies.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">6. Your Rights, Grievance Officer &amp; Contact</h3>
                <p>
                  You can log out, clear cached app preferences from Settings, or request access,
                  correction, or permanent deletion of your account and biometric data by emailing{' '}
                  <strong className="text-cyan-300">Shaktisinh Padhiyar</strong> at{' '}
                  <a
                    href="mailto:shaktisinhpadhiyar771@gmail.com"
                    className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
                  >
                    shaktisinhpadhiyar771@gmail.com
                  </a>
                  .
                </p>
                {onOpenFullPrivacy && (
                  <button
                    type="button"
                    onClick={onOpenFullPrivacy}
                    className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 font-medium cursor-pointer"
                  >
                    Open full Privacy Policy page (/privacy-policy)
                  </button>
                )}
              </section>
            </>
          ) : (
            <>
              <p className="text-white/50 text-[11px]">
                Last updated: January 1, 2027 • Zoya AI Assistant
              </p>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">1. Acceptance of Terms</h3>
                <p>
                  By accessing or signing in to Zoya AI Assistant, you agree to comply with
                  these Terms & Conditions and our Privacy Policy. If you do not agree, please
                  do not use the application.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">2. User Accounts & Security</h3>
                <p>
                  You are responsible for maintaining the confidentiality of your login
                  credentials, App Lock PIN, and devices. You must sign in only with your own
                  Google or registered account.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">3. Acceptable Use</h3>
                <p>
                  You agree not to misuse the AI assistant for unlawful, harmful, abusive,
                  or fraudulent activities, nor attempt to bypass authentication, admin
                  permissions, or rate limits.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">4. AI-Generated Responses</h3>
                <p>
                  Responses from Zoya AI are generated automatically for entertainment,
                  productivity, and general assistance. Always verify critical medical, legal,
                  or financial decisions independently.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">5. Subscriptions, Usage & Refunds</h3>
                <p>
                  Free plans may include usage limits or advertisements. Paid plans, if
                  offered, are subject to the displayed pricing and applicable refund review
                  by the billing administrator.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">6. Service Updates &amp; Termination</h3>
                <p>
                  Features, voice models, and limits may be updated or paused without prior
                  notice. Accounts violating these terms may be suspended or blocked.
                </p>
              </section>

              <section className="space-y-1.5">
                <h3 className="text-sm font-bold text-white">7. Governing Law &amp; Contact</h3>
                <p>
                  These Terms are governed by the laws of India. Operator:{' '}
                  <strong className="text-purple-200">Shaktisinh Padhiyar</strong> •{' '}
                  <a
                    href="mailto:shaktisinhpadhiyar771@gmail.com"
                    className="text-purple-300 hover:text-purple-200 underline underline-offset-2"
                  >
                    shaktisinhpadhiyar771@gmail.com
                  </a>
                  .
                </p>
                {onOpenFullTerms && (
                  <button
                    type="button"
                    onClick={onOpenFullTerms}
                    className="text-purple-300 hover:text-purple-200 underline underline-offset-2 font-medium cursor-pointer"
                  >
                    Open full Terms &amp; Conditions page (/terms)
                  </button>
                )}
              </section>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-white/10 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-bold cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};
