import React from 'react';
import {
  ArrowLeft,
  Cookie,
  ShieldCheck,
  FileText,
  Mail,
  Database,
  Sliders,
  Info,
  RotateCcw,
} from 'lucide-react';

interface CookiesPolicyPageProps {
  onBack: () => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenTerms?: () => void;
  onOpenRefundPolicy?: () => void;
}

const OWNER_NAME = 'Shaktisinh Padhiyar';
const SUPPORT_EMAIL = 'shaktisinhpadhiyar771@gmail.com';
const LAST_UPDATED = 'January 1, 2027';

export const CookiesPolicyPage: React.FC<CookiesPolicyPageProps> = ({
  onBack,
  onOpenPrivacyPolicy,
  onOpenTerms,
  onOpenRefundPolicy,
}) => {
  return (
    <div className="fixed inset-0 w-full h-full bg-[#070913] text-white overflow-y-auto overscroll-contain font-sans">
      {/* Subtle Ambient Background */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] rounded-full bg-amber-600/10 blur-[140px]" />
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
            <div className="w-11 h-11 rounded-2xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center shrink-0">
              <Cookie className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Cookies &amp; Storage Policy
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
            <section aria-labelledby="cp-what" className="space-y-2">
              <h2 id="cp-what" className="text-base font-bold text-white">
                1. What Are Cookies &amp; Browser Storage?
              </h2>
              <p>
                Cookies are small text files stored by a website in your browser. Modern web
                applications also use browser storage technologies such as{' '}
                <strong>localStorage</strong>, <strong>sessionStorage</strong>, and{' '}
                <strong>IndexedDB</strong> to remember your sign-in session and preferences.
              </p>
              <p className="font-medium text-emerald-200/95">
                Currently, Zoya AI Assistant does not use advertising cookies, tracking pixels, or
                third-party analytics scripts (such as Google Analytics or Meta Pixel).
              </p>
            </section>

            <section aria-labelledby="cp-used" className="space-y-3">
              <h2 id="cp-used" className="text-base font-bold text-white flex items-center gap-2">
                <Database className="w-4 h-4 text-amber-300 shrink-0" />
                <span>2. Essential Storage We Currently Use</span>
              </h2>
              <p>
                We use only strictly necessary browser storage needed to run the app smoothly:
              </p>

              <div className="overflow-x-auto rounded-2xl border border-white/10 bg-black/25">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-white/90">
                      <th className="py-3 px-4 font-bold">Category</th>
                      <th className="py-3 px-4 font-bold">Storage Keys / Mechanism</th>
                      <th className="py-3 px-4 font-bold">Purpose</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10 text-white/75">
                    <tr>
                      <td className="py-3 px-4 font-semibold text-white">Authentication</td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        Firebase Auth storage, zoya_user
                      </td>
                      <td className="py-3 px-4">
                        Keeps you signed in securely across page loads and clears on log out.
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-white">Age &amp; Consent</td>
                      <td className="py-3 px-4 font-mono text-[11px]">zoya_age_verification</td>
                      <td className="py-3 px-4">
                        Records your selected age group (18+ / Under 18) and parental consent
                        confirmation where applicable.
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-white">App Lock &amp; Security</td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        zoya_app_lock_enabled, zoya_app_lock_pin_hash, zoya_app_unlocked
                      </td>
                      <td className="py-3 px-4">
                        Remembers App Lock settings and active unlock status for the current session.
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-white">Preferences</td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        zoya_language, zoya_theme_name, zoya_anim_intensity, zoya_sound_vibration,
                        zoya_auto_start, zoya_biometric_login, zoya_storage_display,
                        zoya_storage_notice_ack
                      </td>
                      <td className="py-3 px-4">
                        Saves your language, visual theme, sound/vibration, and UI preferences.
                      </td>
                    </tr>
                    <tr>
                      <td className="py-3 px-4 font-semibold text-white">Admin Console UI</td>
                      <td className="py-3 px-4 font-mono text-[11px]">
                        zoya_admin_theme, zoya_admin_wallpaper
                      </td>
                      <td className="py-3 px-4">
                        Saves visual appearance settings for authorized administrators only.
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </section>

            <section aria-labelledby="cp-future" className="space-y-2">
              <h2 id="cp-future" className="text-base font-bold text-white flex items-center gap-2">
                <Info className="w-4 h-4 text-cyan-300 shrink-0" />
                <span>3. Third-Party Services &amp; Future Advertising</span>
              </h2>
              <p>
                Authentication services such as <strong>Google Firebase</strong> may store
                essential technical tokens in your browser to keep your sign-in session valid.
              </p>
              <p>
                If we introduce non-essential cookies in the future — for example, analytics or
                advertising services such as <strong>Google AdSense</strong> or{' '}
                <strong>Google AdMob</strong> — we will update this policy and ask for your
                consent where required by law before placing non-essential cookies.
              </p>
            </section>

            <section aria-labelledby="cp-manage" className="space-y-2">
              <h2 id="cp-manage" className="text-base font-bold text-white flex items-center gap-2">
                <Sliders className="w-4 h-4 text-purple-300 shrink-0" />
                <span>4. How You Can Manage or Clear Storage</span>
              </h2>
              <ul className="list-disc pl-5 space-y-1.5 text-white/75">
                <li>
                  <strong>Log Out:</strong> Logging out clears your active session data from the
                  browser.
                </li>
                <li>
                  <strong>Browser Settings:</strong> You can delete cookies, localStorage, and site
                  data at any time through your browser&rsquo;s Privacy / Site Settings menu.
                </li>
                <li>
                  Note that clearing essential browser storage will sign you out and reset your
                  saved app preferences (such as language, theme, and App Lock settings).
                </li>
              </ul>
            </section>

            <section aria-labelledby="cp-contact" className="space-y-2">
              <h2 id="cp-contact" className="text-base font-bold text-white">
                5. Contact Information
              </h2>
              <p>
                If you have questions about our use of cookies or browser storage, please contact:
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
                  <Mail className="w-3.5 h-3.5 text-amber-300" />
                  <span className="text-white/55">Support Email:</span>{' '}
                  <a
                    href={`mailto:${SUPPORT_EMAIL}`}
                    className="text-amber-300 hover:text-amber-200 underline underline-offset-2 font-medium"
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
              className="text-amber-300 hover:text-amber-200 underline underline-offset-2 cursor-pointer"
            >
              Return to Zoya AI Assistant
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
