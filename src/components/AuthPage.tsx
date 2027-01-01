import React, { useState, useEffect } from 'react';
import {
  Mail,
  Lock,
  User,
  Eye,
  EyeOff,
  ScanFace,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Camera,
  Check,
  ShieldCheck,
} from 'lucide-react';
import {
  loginWithGoogle,
  loginWithEmail,
  registerWithEmail,
  UserProfile,
  AgeVerificationData,
} from '../lib/firebase';
import { FaceScannerModal } from './FaceScannerModal';
import { FaceBiometricsData } from '../utils/faceBiometrics';
import { AdminPanel } from './AdminPanel';
import { LegalModal, LegalDocType } from './LegalModal';

interface AuthPageProps {
  onLoginSuccess: (user: UserProfile) => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenTerms?: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  onLoginSuccess,
  onOpenPrivacyPolicy,
  onOpenTerms,
}) => {
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [authMethod, setAuthMethod] = useState<'google' | 'email'>('google');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Form inputs (clean and empty - user enters their own credentials)
  const [emailOrPhone, setEmailOrPhone] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Real-time Face Enrollment data during signup
  const [enrolledFace, setEnrolledFace] = useState<FaceBiometricsData | null>(null);

  // Age Verification & Parental Consent (DPDP Act Compliance)
  const [ageGroup, setAgeGroup] = useState<'18+' | 'under_18' | null>(null);
  const [guardianName, setGuardianName] = useState('');
  const [guardianEmail, setGuardianEmail] = useState('');
  const [parentalConsentChecked, setParentalConsentChecked] = useState(false);

  // Real Gmail SMTP Parental OTP State
  const [smtpConfigured, setSmtpConfigured] = useState<boolean | null>(null);
  const [otpInput, setOtpInput] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerifying, setOtpVerifying] = useState(false);
  const [otpCooldown, setOtpCooldown] = useState(0);
  const [otpVerifiedToken, setOtpVerifiedToken] = useState<string | null>(null);
  const [otpVerifiedAt, setOtpVerifiedAt] = useState<string | null>(null);
  const [otpInfoMsg, setOtpInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (ageGroup !== 'under_18' || smtpConfigured !== null) return;
    fetch('/api/auth/parental-otp/status')
      .then((r) => r.json())
      .then((d) => setSmtpConfigured(Boolean(d?.emailConfigured)))
      .catch(() => setSmtpConfigured(false));
  }, [ageGroup, smtpConfigured]);

  useEffect(() => {
    if (otpCooldown <= 0) return;
    const t = setInterval(() => {
      setOtpCooldown((prev) => (prev > 1 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [otpCooldown]);

  const resetParentalOtpState = () => {
    setOtpSent(false);
    setOtpInput('');
    setOtpVerifiedToken(null);
    setOtpVerifiedAt(null);
    setOtpInfoMsg(null);
  };

  const handleSendParentalOtp = async () => {
    setErrorMessage(null);
    setOtpInfoMsg(null);
    const cleanName = guardianName.trim();
    const cleanEmail = guardianEmail.trim().toLowerCase();
    if (!cleanName) {
      setErrorMessage('OTP મોકલતાં પહેલાં માતા-પિતા/વાલીનું પૂરું નામ દાખલ કરો.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMessage('OTP મોકલતાં પહેલાં માતા-પિતા/વાલીનું સાચું email address દાખલ કરો.');
      return;
    }
    setOtpSending(true);
    try {
      const res = await fetch('/api/auth/parental-otp/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guardianName: cleanName, guardianEmail: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data?.emailConfigured === false) {
          setSmtpConfigured(false);
        }
        setErrorMessage(data.error || 'OTP મોકલવામાં સમસ્યા આવી.');
        return;
      }
      setSmtpConfigured(true);
      setOtpSent(true);
      setOtpCooldown(data.resendCooldownSec || 60);
      setOtpInfoMsg('વાલીના ઈમેલ પર 6-અંકનો OTP મોકલી દેવાયો છે (10 મિનિટ માટે માન્ય).');
    } catch {
      setErrorMessage('સર્વર સાથે કનેક્ટ થઈ શક્યું નથી. ફરી પ્રયાસ કરો.');
    } finally {
      setOtpSending(false);
    }
  };

  const handleVerifyParentalOtp = async () => {
    setErrorMessage(null);
    setOtpInfoMsg(null);
    const cleanEmail = guardianEmail.trim().toLowerCase();
    const cleanOtp = otpInput.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setErrorMessage('કૃપા કરીને 6-અંકનો OTP દાખલ કરો.');
      return;
    }
    setOtpVerifying(true);
    try {
      const res = await fetch('/api/auth/parental-otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ guardianEmail: cleanEmail, otp: cleanOtp }),
      });
      const data = await res.json();
      if (!res.ok || !data.otpVerificationToken) {
        setErrorMessage(data.error || 'OTP વેરિફાય થઈ શક્યો નથી.');
        return;
      }
      setOtpVerifiedToken(String(data.otpVerificationToken));
      setOtpVerifiedAt(String(data.verifiedAt || new Date().toISOString()));
      setOtpInfoMsg('વાલીનો ઈમેલ OTP થી સફળતાપૂર્વક વેરિફાય થઈ ગયો! ✓');
    } catch {
      setErrorMessage('સર્વર સાથે કનેક્ટ થઈ શક્યું નથી. ફરી પ્રયાસ કરો.');
    } finally {
      setOtpVerifying(false);
    }
  };

  // Explicit Form & Biometric Consent (unchecked by default)
  const [termsConsentChecked, setTermsConsentChecked] = useState(false);
  const [biometricConsentChecked, setBiometricConsentChecked] = useState(false);

  // Status & Modal states
  const [isLoading, setIsLoading] = useState(false);
  const [isFaceModalOpen, setIsFaceModalOpen] = useState(false);
  const [faceModalMode, setFaceModalMode] = useState<'enroll' | 'verify'>('verify');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [legalDoc, setLegalDoc] = useState<LegalDocType | null>(null);

  const validateAgeAndConsent = (): AgeVerificationData | null => {
    if (!ageGroup) {
      setErrorMessage('કૃપા કરીને પહેલા તમારી ઉંમર પસંદ કરો (18+ અથવા 18 થી નીચે).');
      return null;
    }

    const now = new Date().toISOString();
    if (ageGroup === 'under_18') {
      if (!guardianName.trim()) {
        setErrorMessage('18 થી નીચેના યુઝર્સ માટે માતા-પિતા/વાલીનું પૂરું નામ દાખલ કરવું જરૂરી છે.');
        return null;
      }
      const cleanEmail = guardianEmail.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setErrorMessage('કૃપા કરીને માતા-પિતા/વાલીનું સાચું email address દાખલ કરો.');
        return null;
      }
      if (!otpVerifiedToken) {
        setErrorMessage('આગળ વધવા માટે માતા-પિતા/વાલીના ઈમેલ પર આવેલો 6-અંકનો OTP વેરિફાય કરવો જરૂરી છે.');
        return null;
      }
      if (!parentalConsentChecked) {
        setErrorMessage('આગળ વધવા માટે માતા-પિતા/વાલીની મંજૂરીનું checkbox tick કરવું જરૂરી છે.');
        return null;
      }
      const data: AgeVerificationData = {
        ageGroup: 'under_18',
        parentalConsent: {
          guardianName: guardianName.trim(),
          guardianEmail: cleanEmail,
          consented: true,
          consentedAt: now,
          otpVerified: true,
          otpVerifiedAt: otpVerifiedAt || now,
          otpVerificationToken: otpVerifiedToken,
        },
        verifiedAt: now,
      };
      // Save only safe consent metadata locally (never store signed OTP verification token)
      try {
        localStorage.setItem(
          'zoya_age_verification',
          JSON.stringify({
            ageGroup: 'under_18',
            parentalConsent: {
              guardianName: guardianName.trim(),
              guardianEmail: cleanEmail,
              consented: true,
              consentedAt: now,
              otpVerified: true,
              otpVerifiedAt: otpVerifiedAt || now,
            },
            verifiedAt: now,
          })
        );
      } catch {}
      return data;
    }

    const data: AgeVerificationData = {
      ageGroup: '18+',
      verifiedAt: now,
    };
    try {
      localStorage.setItem('zoya_age_verification', JSON.stringify(data));
    } catch {}
    return data;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    const ageVerification = validateAgeAndConsent();
    if (!ageVerification) return;

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setErrorMessage('Kripya apna poora naam enter karein');
        return;
      }
      if (!emailOrPhone.trim()) {
        setErrorMessage('Kripya Email ya Phone number enter karein');
        return;
      }
      if (password.length < 6) {
        setErrorMessage('Password kam se kam 6 characters ka hona chahiye');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMessage('Dono passwords match nahi kar rahe hain');
        return;
      }
      if (!termsConsentChecked) {
        setErrorMessage(
          'Sign Up કરવા માટે કૃપા કરીને Terms & Conditions અને Privacy Policy ની મંજૂરીનું checkbox tick કરો.'
        );
        return;
      }

      setIsLoading(true);
      try {
        const user = await registerWithEmail(
          fullName.trim(),
          emailOrPhone.trim(),
          password,
          enrolledFace || undefined,
          ageVerification
        );
        onLoginSuccess(user);
      } catch (err: any) {
        setErrorMessage(err.message || 'Signup fail thayo. Kripya dobara prayas karo.');
      } finally {
        setIsLoading(false);
      }
    } else {
      if (!emailOrPhone.trim()) {
        setErrorMessage('Kripya Email ya Phone number enter karein');
        return;
      }
      if (!password) {
        setErrorMessage('Kripya apna password enter karein');
        return;
      }

      setIsLoading(true);
      try {
        const user = await loginWithEmail(emailOrPhone.trim(), password);
        onLoginSuccess({ ...user, ageVerification });
      } catch (err: any) {
        setErrorMessage(err.message || 'Login fail thayo.');
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleGoogleAuth = async () => {
    setErrorMessage(null);
    const ageVerification = validateAgeAndConsent();
    if (!ageVerification) return;

    setIsLoading(true);
    try {
      const user = await loginWithGoogle(ageVerification);
      onLoginSuccess(user);
    } catch (err: any) {
      setErrorMessage(
        err.message || 'Google Sign-In poora nahi ho saka. Kripya dobara try karein.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenFaceEnrollment = () => {
    setErrorMessage(null);
    if (!biometricConsentChecked) {
      setErrorMessage(
        'Face ID સેટ કરતાં પહેલાં કૃપા કરીને બાયોમેટ્રિક ડેટા મંજૂરીનું checkbox tick કરો.'
      );
      return;
    }
    setFaceModalMode('enroll');
    setIsFaceModalOpen(true);
  };

  const handleOpenFaceLogin = () => {
    setErrorMessage(null);
    const ageVerification = validateAgeAndConsent();
    if (!ageVerification) return;
    setFaceModalMode('verify');
    setIsFaceModalOpen(true);
  };

  if (isAdminOpen) {
    return (
      <AdminPanel
        onBackToApp={() => setIsAdminOpen(false)}
        onLoginAsUser={(user) => {
          setIsAdminOpen(false);
          onLoginSuccess(user);
        }}
      />
    );
  }

  return (
    <div className="relative min-h-screen w-full flex flex-col items-center justify-center bg-[#070913] px-4 py-8 font-sans select-none overflow-y-auto">
      {/* Background Cyber Ambient Lights */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-purple-600/15 rounded-full blur-[100px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-80 h-80 bg-blue-600/10 rounded-full blur-[100px] pointer-events-none" />

      {/* Hidden / Discreet Admin Access Gate Trigger - Always subtle & confidential */}
      <button
        type="button"
        onClick={() => setIsAdminOpen(true)}
        className="absolute top-4 right-4 p-2 text-[#46547a]/60 hover:text-purple-400 hover:bg-purple-900/20 transition-all rounded-xl focus:outline-none opacity-40 hover:opacity-100 z-30 cursor-pointer"
        title="Admin Console"
        aria-label="Admin Console"
      >
        <Lock className="w-4 h-4" />
      </button>

      {/* Main Auth Card Container - Clean and authentic */}
      <div className="relative z-10 w-full max-w-[390px] rounded-[36px] bg-[#0c1020]/90 border border-[#232c4a] p-7 shadow-2xl backdrop-blur-xl flex flex-col items-center mb-6">

        {/* Top Logo */}
        <div className="flex flex-col items-center mt-1 mb-5">
          {/* Glowing Equalizer Soundwave Bars */}
          <div className="flex items-center space-x-1 mb-1">
            <span className="w-1.5 h-3 bg-cyan-400 rounded-full shadow-[0_0_8px_#22d3ee]" />
            <span className="w-1.5 h-5 bg-sky-400 rounded-full shadow-[0_0_10px_#38bdf8]" />
            <span className="w-1.5 h-7 bg-indigo-400 rounded-full shadow-[0_0_12px_#818cf8]" />
            <span className="w-1.5 h-5 bg-sky-400 rounded-full shadow-[0_0_10px_#38bdf8]" />
            <span className="w-1.5 h-3 bg-cyan-400 rounded-full shadow-[0_0_8px_#22d3ee]" />
          </div>

          <h1 className="text-3xl font-extrabold tracking-wide bg-gradient-to-r from-purple-400 via-pink-400 to-indigo-300 bg-clip-text text-transparent">
            Zoya
          </h1>
          <p className="text-xs text-white/50 tracking-wider font-medium mt-0.5">
            AI Voice Assistant
          </p>
        </div>

        {/* Header Title */}
        <div className="w-full text-left mb-4">
          <h2 className="text-xl font-bold text-white tracking-tight">
            {mode === 'login' ? 'Welcome Back' : 'Create Account'}
          </h2>
          <p className="text-xs text-white/50 mt-1">
            {mode === 'login'
              ? 'Sign in to continue with Zoya'
              : 'Sign up to start voice chatting with Zoya'}
          </p>
        </div>

        {/* Age Verification (18+ / Under 18 with Parental Consent) */}
        <fieldset className="w-full mb-4 rounded-2xl bg-[#101426]/90 border border-[#232c4a] p-3.5 space-y-2.5">
          <legend className="px-1.5 text-[11px] font-semibold text-white/80 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-300" />
            <span>તમારી ઉંમર પસંદ કરો (Age Check)</span>
          </legend>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              aria-pressed={ageGroup === '18+'}
              onClick={() => {
                setAgeGroup('18+');
                setErrorMessage(null);
              }}
              className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                ageGroup === '18+'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 shadow-sm'
                  : 'bg-[#121629] border-white/10 text-white/70 hover:text-white hover:border-white/25'
              }`}
            >
              18+ (18 કે વધુ)
            </button>

            <button
              type="button"
              aria-pressed={ageGroup === 'under_18'}
              onClick={() => {
                setAgeGroup('under_18');
                setErrorMessage(null);
              }}
              className={`py-2 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                ageGroup === 'under_18'
                  ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-sm'
                  : 'bg-[#121629] border-white/10 text-white/70 hover:text-white hover:border-white/25'
              }`}
            >
              Under 18 (18 થી નીચે)
            </button>
          </div>

          {ageGroup === 'under_18' && (
            <div className="pt-2 border-t border-white/10 space-y-2.5">
              <p className="text-[11px] text-amber-200/90 leading-snug">
                18 વર્ષથી નીચેના યુઝર્સ માટે માતા-પિતા અથવા વાલીની OTP દ્વારા મંજૂરી જરૂરી છે:
              </p>

              {smtpConfigured === false && (
                <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-400/40 text-[11px] text-amber-100 leading-snug">
                  Gmail OTP સર્વિસ હજુ સેટ કરવાની બાકી છે. Admin Settings → Secrets માં{' '}
                  <span className="font-mono">SMTP_EMAIL</span> અને{' '}
                  <span className="font-mono">SMTP_APP_PASSWORD</span> મૂક્યા પછી અસલી OTP ઈમેલ જશે.
                </div>
              )}

              <input
                type="text"
                value={guardianName}
                onChange={(e) => {
                  setGuardianName(e.target.value);
                  if (otpVerifiedToken) resetParentalOtpState();
                }}
                placeholder="માતા-પિતા / વાલીનું પૂરું નામ (Guardian Name)"
                aria-label="Parent or Guardian Full Name"
                disabled={isLoading || otpSending}
                className="w-full py-2.5 px-3 rounded-xl bg-[#0c1020] border border-amber-400/30 text-xs text-white placeholder-white/55 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all"
              />

              <div className="flex items-center space-x-2">
                <input
                  type="email"
                  value={guardianEmail}
                  onChange={(e) => {
                    setGuardianEmail(e.target.value);
                    resetParentalOtpState();
                  }}
                  placeholder="વાલીનું Email (Guardian Email)"
                  aria-label="Parent or Guardian Email"
                  disabled={isLoading || otpSending || Boolean(otpVerifiedToken)}
                  className="flex-1 min-w-0 py-2.5 px-3 rounded-xl bg-[#0c1020] border border-amber-400/30 text-xs text-white placeholder-white/55 focus:outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all disabled:opacity-60"
                />
                {!otpVerifiedToken && (
                  <button
                    type="button"
                    disabled={otpSending || otpCooldown > 0 || isLoading}
                    onClick={handleSendParentalOtp}
                    className="shrink-0 px-3 py-2.5 rounded-xl bg-amber-500/25 hover:bg-amber-500/35 border border-amber-400/50 text-amber-100 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {otpSending
                      ? '...'
                      : otpCooldown > 0
                      ? `${otpCooldown}s`
                      : otpSent
                      ? 'Resend'
                      : 'Send OTP'}
                  </button>
                )}
              </div>

              {otpSent && !otpVerifiedToken && (
                <div className="flex items-center space-x-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={otpInput}
                    onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="6-અંકનો OTP દાખલ કરો"
                    aria-label="6-digit Parental Consent OTP"
                    disabled={otpVerifying || isLoading}
                    className="flex-1 min-w-0 py-2.5 px-3 rounded-xl bg-[#0c1020] border border-cyan-400/40 text-xs text-white placeholder-white/55 tracking-widest font-mono focus:outline-none focus:border-cyan-400 transition-all"
                  />
                  <button
                    type="button"
                    disabled={otpVerifying || otpInput.length !== 6 || isLoading}
                    onClick={handleVerifyParentalOtp}
                    className="shrink-0 px-3.5 py-2.5 rounded-xl bg-cyan-500/25 hover:bg-cyan-500/35 border border-cyan-400/50 text-cyan-100 text-[11px] font-bold transition-all cursor-pointer disabled:opacity-50"
                  >
                    {otpVerifying ? '...' : 'Verify'}
                  </button>
                </div>
              )}

              {otpVerifiedToken && (
                <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200 text-[11px] font-semibold">
                  <span className="flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    વાલીનો ઈમેલ OTP થી વેરિફાય ✓
                  </span>
                  <button
                    type="button"
                    onClick={resetParentalOtpState}
                    className="text-[10px] underline text-white/75 hover:text-white cursor-pointer"
                  >
                    બદલો
                  </button>
                </div>
              )}

              {otpInfoMsg && !otpVerifiedToken && (
                <p className="text-[11px] text-cyan-200 leading-snug">{otpInfoMsg}</p>
              )}

              <label className="flex items-start space-x-2.5 cursor-pointer pt-0.5">
                <input
                  type="checkbox"
                  checked={parentalConsentChecked}
                  onChange={(e) => setParentalConsentChecked(e.target.checked)}
                  disabled={isLoading}
                  className="mt-0.5 w-4 h-4 accent-amber-400 rounded shrink-0 cursor-pointer"
                />
                <span className="text-[11px] text-white/80 leading-relaxed">
                  હું માતા-પિતા/વાલી છું અને મારા બાળકને Zoya AI Assistant વાપરવાની તથા Privacy
                  Policy અને Terms મુજબ ડેટા પ્રોસેસિંગની મંજૂરી આપું છું.
                </span>
              </label>
            </div>
          )}
        </fieldset>

        {/* Tab Switcher: Google vs Email */}
        <div className="w-full grid grid-cols-2 p-1 rounded-2xl bg-[#121629] border border-[#1e2640] mb-4">
          <button
            type="button"
            onClick={() => setAuthMethod('google')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
              authMethod === 'google'
                ? 'bg-[#1b213b] text-white shadow-md'
                : 'text-white/50 hover:text-white'
            }`}
          >
            {/* Google Colored Logo */}
            <svg className="w-3.5 h-3.5" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.04h3.88c2.27-2.09 3.665-5.17 3.665-9.14z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.04c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.13C3.25 21.36 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.28c-.25-.72-.38-1.49-.38-2.28s.13-1.56.38-2.28V6.59H1.26C.46 8.19 0 10.03 0 12s.46 3.81 1.26 5.41l4.02-3.13z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.64 1.26 6.59l4.02 3.13c.95-2.83 3.6-4.97 6.72-4.97z"
              />
            </svg>
            <span>Google</span>
          </button>

          <button
            type="button"
            onClick={() => setAuthMethod('email')}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center space-x-2 transition-all cursor-pointer ${
              authMethod === 'email'
                ? 'bg-[#1b213b] text-white shadow-md'
                : 'text-white/50 hover:text-white'
            }`}
          >
            <Mail className="w-3.5 h-3.5 text-white/70" />
            <span>Email</span>
          </button>
        </div>

        {/* Continue with Google Button */}
        <button
          type="button"
          onClick={handleGoogleAuth}
          disabled={isLoading}
          className="w-full py-3 px-4 rounded-2xl bg-white text-gray-900 font-semibold text-xs tracking-wide flex items-center justify-center space-x-2 shadow-lg hover:bg-gray-100 active:scale-[0.98] transition-all mb-4 cursor-pointer"
        >
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-gray-600" />
          ) : (
            <svg className="w-4 h-4" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.04h3.88c2.27-2.09 3.665-5.17 3.665-9.14z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.04c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.26v3.13C3.25 21.36 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.28 14.28c-.25-.72-.38-1.49-.38-2.28s.13-1.56.38-2.28V6.59H1.26C.46 8.19 0 10.03 0 12s.46 3.81 1.26 5.41l4.02-3.13z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.64 1.26 6.59l4.02 3.13c.95-2.83 3.6-4.97 6.72-4.97z"
              />
            </svg>
          )}
          <span>{isLoading ? 'Connecting...' : 'Continue with Google'}</span>
        </button>

        {/* Divider OR */}
        <div className="w-full flex items-center my-2">
          <div className="flex-1 h-[1px] bg-white/10" />
          <span className="px-3 text-[11px] font-semibold text-white/60 tracking-wider">
            OR
          </span>
          <div className="flex-1 h-[1px] bg-white/10" />
        </div>

        {/* Error message with instant Sign Up button */}
        {errorMessage && (
          <div className="w-full mt-2 p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs flex flex-col space-y-2 animate-shake">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span className="leading-relaxed">{errorMessage}</span>
            </div>
            {mode === 'login' && errorMessage.includes('Sign Up') && (
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setErrorMessage(null);
                }}
                className="self-end px-3 py-1 rounded-lg bg-purple-600/40 hover:bg-purple-600/60 border border-purple-400/40 text-white font-semibold text-[11px] transition-all cursor-pointer flex items-center space-x-1"
              >
                <span>હવે Sign Up કરો</span>
                <span>➔</span>
              </button>
            )}
          </div>
        )}

        {/* Credentials Form */}
        <form onSubmit={handleSubmit} className="w-full space-y-3 mt-2">
          {mode === 'signup' && (
            <div className="relative flex items-center">
              <span className="absolute left-4 text-white/60">
                <User className="w-4 h-4" />
              </span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name"
                aria-label="Full Name"
                autoComplete="name"
                disabled={isLoading}
                className="w-full py-3.5 pl-11 pr-4 rounded-2xl bg-[#101426] border border-[#232c4a] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
              />
            </div>
          )}

          {/* Email or Phone Number */}
          <div className="relative flex items-center">
            <span className="absolute left-4 text-white/60">
              <Mail className="w-4 h-4" />
            </span>
            <input
              type="text"
              value={emailOrPhone}
              onChange={(e) => setEmailOrPhone(e.target.value)}
              placeholder="Email or Phone Number"
              aria-label="Email or Phone Number"
              autoComplete="username"
              disabled={isLoading}
              className="w-full py-3.5 pl-11 pr-4 rounded-2xl bg-[#101426] border border-[#232c4a] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
            />
          </div>

          {/* Password */}
          <div className="relative flex items-center">
            <span className="absolute left-4 text-white/60">
              <Lock className="w-4 h-4" />
            </span>
            <input
              type={showPassword ? 'text' : 'password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              disabled={isLoading}
              className="w-full py-3.5 pl-11 pr-11 rounded-2xl bg-[#101426] border border-[#232c4a] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-4 text-white/60 hover:text-white/70 transition-colors cursor-pointer"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>

          {/* Confirm Password (For Sign Up) */}
          {mode === 'signup' && (
            <div className="relative flex items-center">
              <span className="absolute left-4 text-white/60">
                <Lock className="w-4 h-4" />
              </span>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm Password"
                aria-label="Confirm Password"
                autoComplete="new-password"
                disabled={isLoading}
                className="w-full py-3.5 pl-11 pr-11 rounded-2xl bg-[#101426] border border-[#232c4a] text-xs text-white placeholder-white/55 focus:outline-none focus:border-purple-500 focus:ring-1 focus:ring-purple-500 transition-all"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-4 text-white/60 hover:text-white/70 transition-colors cursor-pointer"
              >
                {showConfirmPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          )}

          {/* REAL FACE ID ENROLLMENT TRIGGER DURING SIGN UP */}
          {mode === 'signup' && (
            <div className="pt-1 space-y-2">
              <label className="flex items-start space-x-2.5 cursor-pointer px-1">
                <input
                  type="checkbox"
                  checked={biometricConsentChecked}
                  onChange={(e) => {
                    setBiometricConsentChecked(e.target.checked);
                    if (!e.target.checked) setEnrolledFace(null);
                  }}
                  disabled={isLoading}
                  className="mt-0.5 w-4 h-4 accent-cyan-400 rounded shrink-0 cursor-pointer"
                />
                <span className="text-[11px] text-white/75 leading-relaxed">
                  (Optional) હું Face ID લૉગિન માટે મારા ફેસ બાયોમેટ્રિક ફીચર્સ સ્કેન કરીને સર્વર પર
                  સુરક્ષિત રીતે સેવ કરવાની મંજૂરી આપું છું.
                </span>
              </label>

              <button
                type="button"
                onClick={handleOpenFaceEnrollment}
                className={`w-full py-3 px-4 rounded-2xl border text-xs font-semibold flex items-center justify-between transition-all cursor-pointer ${
                  enrolledFace
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : biometricConsentChecked
                    ? 'bg-[#12162a] border-cyan-500/40 hover:border-cyan-400 text-cyan-300'
                    : 'bg-[#12162a]/60 border-white/10 text-white/50 hover:border-white/25'
                }`}
              >
                <div className="flex items-center space-x-2.5">
                  {enrolledFace ? (
                    <div className="relative">
                      {enrolledFace.photo ? (
                        <img
                          src={enrolledFace.photo}
                          alt="Enrolled Face"
                          className="w-7 h-7 rounded-full object-cover border border-emerald-400"
                        />
                      ) : (
                        <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                      )}
                    </div>
                  ) : (
                    <ScanFace className="w-5 h-5 text-cyan-400" />
                  )}
                  <span>
                    {enrolledFace
                      ? 'Face ID સેટ થઈ ગયું (Enrolled) ✓'
                      : 'Face ID સેટ કરો (Setup Face ID)'}
                  </span>
                </div>
                <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-white/10 text-white/80">
                  {enrolledFace ? 'બદલો' : 'કેમેરા'}
                </span>
              </button>
              <p className="text-[10px] text-white/50 px-1">
                {enrolledFace
                  ? 'તમારો ફેસ રજીસ્ટર થઈ ગયો છે. લૉગિન વખતે આ ફેસ સ્કેન કરીને આવી શકશો.'
                  : 'ઉપરનું checkbox tick કરીને જ કેમેરાથી Face ID સેટ કરી શકશો.'}
              </p>
            </div>
          )}

          {/* Explicit Sign Up Consent Checkbox */}
          {mode === 'signup' && (
            <label className="flex items-start space-x-2.5 cursor-pointer rounded-2xl bg-[#101426]/80 border border-white/10 p-3">
              <input
                type="checkbox"
                checked={termsConsentChecked}
                onChange={(e) => setTermsConsentChecked(e.target.checked)}
                disabled={isLoading}
                className="mt-0.5 w-4 h-4 accent-purple-500 rounded shrink-0 cursor-pointer"
              />
              <span className="text-[11px] text-white/80 leading-relaxed">
                હું{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (onOpenTerms) onOpenTerms();
                    else setLegalDoc('terms');
                  }}
                  className="text-purple-300 hover:text-purple-200 underline underline-offset-2 font-medium cursor-pointer"
                >
                  Terms &amp; Conditions
                </button>{' '}
                અને{' '}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (onOpenPrivacyPolicy) onOpenPrivacyPolicy();
                    else setLegalDoc('privacy');
                  }}
                  className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 font-medium cursor-pointer"
                >
                  Privacy Policy
                </button>{' '}
                સાથે સંમત છું અને મારા એકાઉન્ટ ડેટાના પ્રોસેસિંગની મંજૂરી આપું છું.
              </span>
            </label>
          )}

          {/* Submit Button (Gradient Purple Pill Button) */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl font-bold text-xs tracking-wider text-white bg-gradient-to-r from-[#9333ea] via-[#7c3aed] to-[#4f46e5] shadow-lg shadow-purple-500/25 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer mt-1 flex items-center justify-center space-x-2"
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <span>{mode === 'login' ? 'Login' : 'Sign Up'}</span>
            )}
          </button>
        </form>

        {/* Toggle Login <-> Sign Up */}
        <div className="mt-4 text-center">
          <p className="text-xs text-white/50">
            {mode === 'login' ? (
              <>
                Don't have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('signup');
                    setErrorMessage(null);
                  }}
                  className="text-purple-400 font-semibold hover:text-purple-300 ml-1 transition-colors underline-offset-2 hover:underline cursor-pointer"
                >
                  Sign Up
                </button>
              </>
            ) : (
              <>
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setErrorMessage(null);
                  }}
                  className="text-purple-400 font-semibold hover:text-purple-300 ml-1 transition-colors underline-offset-2 hover:underline cursor-pointer"
                >
                  Log In
                </button>
              </>
            )}
          </p>
        </div>

        {/* Real-time Face Login Biometric Trigger */}
        <div className="mt-6 flex flex-col items-center">
          <button
            type="button"
            onClick={handleOpenFaceLogin}
            disabled={isLoading}
            className="group relative flex items-center justify-center w-14 h-14 rounded-full bg-[#12172a] border border-[#2a3558] hover:border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.15)] hover:shadow-[0_0_20px_rgba(34,211,238,0.35)] active:scale-95 transition-all cursor-pointer"
            title="Real-Time Face Login"
          >
            <ScanFace className="w-6 h-6 text-cyan-400 group-hover:scale-110 transition-transform" />
          </button>
          <span className="text-[11px] text-white/60 font-medium mt-1.5 tracking-wide">
            Face Login
          </span>
        </div>

        {/* Privacy Policy & Terms and Conditions Links */}
        <div className="mt-5 pt-3 border-t border-white/5 w-full flex flex-col items-center space-y-2 text-[11px] text-white/50">
          <p className="text-center leading-relaxed">
            By continuing, you agree to our{' '}
            <button
              type="button"
              onClick={() => {
                if (onOpenTerms) {
                  onOpenTerms();
                } else {
                  setLegalDoc('terms');
                }
              }}
              className="text-purple-300 hover:text-purple-200 underline underline-offset-2 font-medium cursor-pointer"
            >
              Terms & Conditions
            </button>{' '}
            and{' '}
            <button
              type="button"
              onClick={() => {
                if (onOpenPrivacyPolicy) {
                  onOpenPrivacyPolicy();
                } else {
                  setLegalDoc('privacy');
                }
              }}
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2 font-medium cursor-pointer"
            >
              Privacy Policy
            </button>
            .
          </p>
          <div className="w-full flex items-center justify-between text-[11px] text-white/55 pt-1">
            <span>Secure Sign-In</span>
            <button
              type="button"
              onClick={() => setIsAdminOpen(true)}
              className="p-1 hover:text-white/60 transition-colors cursor-pointer opacity-30 hover:opacity-100"
              title="Console"
              aria-label="Console"
            >
              <Lock className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[10px] text-white/55 text-center leading-relaxed pt-1">
            © {new Date().getFullYear()} Zoya AI Assistant • Shaktisinh Padhiyar • Ahmedabad, Gujarat, India - 380006 •{' '}
            <a
              href="mailto:shaktisinhpadhiyar771@gmail.com"
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
            >
              shaktisinhpadhiyar771@gmail.com
            </a>
          </p>
        </div>
      </div>

      {/* Real-Time Live Webcam Face Scanner Modal for Enrollment or Verification */}
      <FaceScannerModal
        isOpen={isFaceModalOpen}
        mode={faceModalMode}
        onClose={() => setIsFaceModalOpen(false)}
        onEnrolled={(faceData) => {
          setEnrolledFace(faceData);
          setIsFaceModalOpen(false);
        }}
        onVerified={(verifiedUser) => {
          setIsFaceModalOpen(false);
          let savedAge: AgeVerificationData | undefined;
          try {
            const raw = localStorage.getItem('zoya_age_verification');
            if (raw) savedAge = JSON.parse(raw);
          } catch {}
          onLoginSuccess(savedAge ? { ...verifiedUser, ageVerification: savedAge } : verifiedUser);
        }}
      />

      {/* Privacy Policy & Terms Modal */}
      <LegalModal
        docType={legalDoc}
        onClose={() => setLegalDoc(null)}
        onSwitchDoc={(doc) => setLegalDoc(doc)}
        onOpenFullPrivacy={() => {
          setLegalDoc(null);
          onOpenPrivacyPolicy?.();
        }}
        onOpenFullTerms={() => {
          setLegalDoc(null);
          onOpenTerms?.();
        }}
      />
    </div>
  );
};
