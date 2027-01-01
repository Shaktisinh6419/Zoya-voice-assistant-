import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Bell,
  Volume2,
  VolumeX,
  Play,
  Database,
  Globe,
  Palette,
  Sparkles,
  ShieldCheck,
  Lock,
  Unlock,
  Fingerprint,
  Home,
  MessageCircle,
  Compass,
  Settings as SettingsIcon,
  Wifi,
  Battery,
  Check,
  Trash2,
  RefreshCw,
  LogOut,
  X,
  AlertTriangle,
  Info,
  Crown,
  Clock,
} from 'lucide-react';
import {
  UserProfile,
  ProStatusResponse,
  deleteVoiceAndSessionData,
  deleteCurrentUserAccount,
  hashAppLockPin,
} from '../lib/firebase';
import { ThemeMood } from '../services/liveSession';
import { AdminPanel } from './AdminPanel';

interface ProfileViewProps {
  currentUser: UserProfile;
  selectedVoice: string;
  mood: ThemeMood;
  isPro?: boolean;
  proStatus?: ProStatusResponse | null;
  onOpenProUpgrade?: (featureLabel?: string) => void;
  onSelectVoice: (voice: string) => void;
  onSelectMood: (mood: ThemeMood) => void;
  onNavigateHome: () => void;
  onNavigateChat: () => void;
  onNavigateExplore: () => void;
  onLogout: () => void;
  onAccountDeleted?: () => void;
  onTriggerAppLock?: () => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenTerms?: () => void;
  onOpenCookiesPolicy?: () => void;
  onOpenRefundPolicy?: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  selectedVoice,
  mood,
  isPro = false,
  proStatus = null,
  onOpenProUpgrade,
  onSelectVoice,
  onSelectMood,
  onNavigateHome,
  onNavigateChat,
  onNavigateExplore,
  onLogout,
  onAccountDeleted,
  onTriggerAppLock,
  onOpenPrivacyPolicy,
  onOpenTerms,
  onOpenCookiesPolicy,
  onOpenRefundPolicy,
}) => {
  // Navigation / Admin Gate
  const [isAdminOpen, setIsAdminOpen] = useState(false);

  // Settings State (Persisted)
  const [soundVibration, setSoundVibration] = useState<boolean>(() => {
    const saved = localStorage.getItem('zoya_sound_vibration');
    return saved !== null ? saved === 'true' : true;
  });

  const [autoStartEnabled, setAutoStartEnabled] = useState<boolean>(() => {
    return localStorage.getItem('zoya_auto_start') === 'true';
  });

  const getActualStorageLabel = () => {
    try {
      let bytes = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i) || '';
        const val = localStorage.getItem(key) || '';
        bytes += (key.length + val.length) * 2;
      }
      return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`;
    } catch {
      return '0 KB';
    }
  };

  const [storageUsed, setStorageUsed] = useState<string>(() => getActualStorageLabel());

  const [selectedLanguage, setSelectedLanguage] = useState<string>(() => {
    return localStorage.getItem('zoya_language') || 'English (IN)';
  });

  const [selectedTheme, setSelectedTheme] = useState<string>(() => {
    return localStorage.getItem('zoya_theme_name') || 'Dark';
  });

  const [animationIntensity, setAnimationIntensity] = useState<'High' | 'Medium' | 'Low'>(() => {
    return (localStorage.getItem('zoya_anim_intensity') as any) || 'High';
  });

  const [appLockEnabled, setAppLockEnabled] = useState<boolean>(() => {
    return localStorage.getItem('zoya_app_lock_enabled') === 'true';
  });

  const [biometricLoginEnabled, setBiometricLoginEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('zoya_biometric_login');
    return saved !== null ? saved === 'true' : true;
  });

  // Modals
  const [isNotificationsModalOpen, setIsNotificationsModalOpen] = useState(false);
  const [isAutoStartModalOpen, setIsAutoStartModalOpen] = useState(false);
  const [isStorageModalOpen, setIsStorageModalOpen] = useState(false);
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const [isThemeModalOpen, setIsThemeModalOpen] = useState(false);
  const [isAnimationModalOpen, setIsAnimationModalOpen] = useState(false);
  const [isPrivacyModalOpen, setIsPrivacyModalOpen] = useState(false);
  const [isDeleteAccountModalOpen, setIsDeleteAccountModalOpen] = useState(false);
  const [isPinSetupModalOpen, setIsPinSetupModalOpen] = useState(false);

  // Account Deletion & Data Cleanup State
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteConsentChecked, setDeleteConsentChecked] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isClearingVoiceData, setIsClearingVoiceData] = useState(false);

  // Feedback Notification Banner
  const [toastMsg, setToastMsg] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);

  // Notifications detail settings
  const [notifSound, setNotifSound] = useState(true);
  const [notifVibrate, setNotifVibrate] = useState(true);
  const [notifPush, setNotifPush] = useState(true);

  // PIN Setup State
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinStep, setPinStep] = useState<'create' | 'confirm'>('create');
  const [pinError, setPinError] = useState<string | null>(null);

  // Assistant Greeting Sound / Demo
  const [isGreeting, setIsGreeting] = useState(false);

  // Close any open settings modal with Escape key for keyboard accessibility
  useEffect(() => {
    const anyModalOpen =
      isNotificationsModalOpen ||
      isAutoStartModalOpen ||
      isStorageModalOpen ||
      isLanguageModalOpen ||
      isThemeModalOpen ||
      isAnimationModalOpen ||
      isPrivacyModalOpen ||
      isDeleteAccountModalOpen ||
      isPinSetupModalOpen;
    if (!anyModalOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsNotificationsModalOpen(false);
        setIsAutoStartModalOpen(false);
        setIsStorageModalOpen(false);
        setIsLanguageModalOpen(false);
        setIsThemeModalOpen(false);
        setIsAnimationModalOpen(false);
        setIsPrivacyModalOpen(false);
        if (!isDeletingAccount) {
          setIsDeleteAccountModalOpen(false);
        }
        setIsPinSetupModalOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    isNotificationsModalOpen,
    isAutoStartModalOpen,
    isStorageModalOpen,
    isLanguageModalOpen,
    isThemeModalOpen,
    isAnimationModalOpen,
    isPrivacyModalOpen,
    isDeleteAccountModalOpen,
    isDeletingAccount,
    isPinSetupModalOpen,
  ]);

  const handleRowKeyDown = (e: React.KeyboardEvent, action: () => void) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      action();
    }
  };

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setToastMsg({ text, type });
    setTimeout(() => setToastMsg(null), 3000);
  };

  // Sound Feedback Helper
  const playFeedbackTone = (freq = 880, duration = 0.15) => {
    if (!soundVibration) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + duration);
    } catch {}
  };

  // Toggle Sound & Vibration
  const handleToggleSoundVibration = () => {
    const next = !soundVibration;
    setSoundVibration(next);
    localStorage.setItem('zoya_sound_vibration', String(next));
    if (next) {
      playFeedbackTone(660);
      showToast('Sound & Vibration ચાલુ કરવામાં આવ્યું (Enabled)');
    } else {
      showToast('Sound & Vibration બંધ કરવામાં આવ્યું (Muted)', 'info');
    }
  };

  // Toggle Biometric Login
  const handleToggleBiometricLogin = () => {
    const next = !biometricLoginEnabled;
    setBiometricLoginEnabled(next);
    localStorage.setItem('zoya_biometric_login', String(next));
    playFeedbackTone(next ? 750 : 450);
    showToast(
      next
        ? 'Biometric Login સક્રિય કરવામાં આવ્યું (Face ID / Fingerprint Enabled)'
        : 'Biometric Login નિષ્ક્રિય કરવામાં આવ્યું (Disabled)',
      next ? 'success' : 'info'
    );
  };

  // Toggle App Lock
  const handleToggleAppLock = () => {
    if (!appLockEnabled) {
      // Prompt for PIN setup
      setPinStep('create');
      setNewPin('');
      setConfirmPin('');
      setPinError(null);
      setIsPinSetupModalOpen(true);
    } else {
      // Disable App Lock
      localStorage.removeItem('zoya_app_lock_enabled');
      setAppLockEnabled(false);
      showToast('App Lock નિષ્ક્રિય કરવામાં આવ્યું (App Lock Disabled)', 'info');
    }
  };

  // Save PIN (hashed with random salt, never stored in plaintext or shown in toast)
  const handleSavePin = async (pinValue: string) => {
    try {
      const hashed = await hashAppLockPin(pinValue);
      localStorage.setItem('zoya_app_lock_pin_hash', hashed);
      localStorage.removeItem('zoya_app_lock_pin');
      localStorage.setItem('zoya_app_lock_enabled', 'true');
      setAppLockEnabled(true);
      setIsPinSetupModalOpen(false);
      playFeedbackTone(880);
      showToast('App Lock સેટ થઈ ગયું! (App Lock Enabled)');
    } catch {
      showToast('PIN સેવ કરવામાં સમસ્યા આવી. ફરી પ્રયાસ કરો.', 'error');
    }
  };

  // Handle Clear Local Preference Cache
  const handleClearCache = () => {
    playFeedbackTone(550);
    try {
      localStorage.removeItem('zoya_storage_display');
    } catch {}
    setStorageUsed(getActualStorageLabel());
    setIsStorageModalOpen(false);
    showToast('લોકલ બ્રાઉઝર કેશ માહિતી રિફ્રેશ થઈ ગઈ! (Browser Storage Refreshed)');
  };

  // Send Test Notification
  const handleSendTestNotification = () => {
    playFeedbackTone(980, 0.25);
    showToast('🔔 Zoya Alert: Voice Assistant is ready to chat with you!', 'info');
  };

  // Assistant Card Greeting
  const handleAssistantGreeting = () => {
    setIsGreeting(true);
    playFeedbackTone(700, 0.2);
    setTimeout(() => {
      showToast('“Haanji Shaktisinh! Zoya is online and always with you ✨”', 'info');
      setIsGreeting(false);
    }, 400);
  };

  if (isAdminOpen) {
    return <AdminPanel onBackToApp={() => setIsAdminOpen(false)} />;
  }

  return (
    <div className="fixed inset-0 w-full h-full bg-[#060818] text-white flex flex-col font-sans select-none overflow-y-auto overscroll-contain">
      {/* Background Ambient Curved Aura Glow (Exact match to screenshot) */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        {/* Soft Cosmic Aurora curved ribbons */}
        <div className="absolute top-[15%] -left-[20%] w-[600px] h-[600px] rounded-full bg-gradient-to-tr from-blue-600/25 via-indigo-600/15 to-transparent blur-[140px]" />
        <div className="absolute top-[40%] -right-[20%] w-[650px] h-[650px] rounded-full bg-gradient-to-bl from-blue-500/20 via-purple-600/15 to-transparent blur-[150px]" />
        <div className="absolute bottom-[5%] left-[10%] w-[450px] h-[450px] rounded-full bg-blue-700/15 blur-[120px]" />
        {/* Subtle Cyber Grid */}
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage: 'radial-gradient(rgba(255, 255, 255, 0.2) 1.2px, transparent 1.2px)',
            backgroundSize: '24px 24px',
          }}
        />
      </div>

      {/* Main Content Container (Mobile Screen Framing) */}
      <div className="relative z-10 w-full max-w-md mx-auto px-5 pt-3">
        {/* 1. Top Status Bar (9:41, Cellular, Wifi, Battery) */}
        <div className="w-full flex items-center justify-between text-xs text-white/90 font-medium pt-1 pb-3 px-1">
          <span className="font-semibold tracking-tight text-[13px]">9:41</span>
          <div className="flex items-center space-x-2 text-white/80">
            {/* Cellular signal bars */}
            <svg className="w-4 h-3.5 fill-current" viewBox="0 0 16 12">
              <rect x="0" y="9" width="2.5" height="3" rx="0.5" />
              <rect x="4" y="6" width="2.5" height="6" rx="0.5" />
              <rect x="8" y="3" width="2.5" height="9" rx="0.5" />
              <rect x="12" y="0" width="2.5" height="12" rx="0.5" />
            </svg>
            <Wifi className="w-4 h-4" />
            <Battery className="w-5 h-4" />
          </div>
        </div>

        {/* 2. Top Navigation Header: < Settings */}
        <div className="w-full flex items-center py-2 mb-3">
          <button
            onClick={onNavigateHome}
            className="p-1 -ml-2 rounded-full text-white/90 hover:text-white active:scale-95 transition-all cursor-pointer flex items-center"
            title="Go to Home"
          >
            <ChevronLeft className="w-7 h-7 stroke-[2.5]" />
          </button>
          <h1 className="text-xl font-bold text-white tracking-wide ml-2">Settings</h1>
        </div>

        {/* Toast Notification Alert */}
        {toastMsg && (
          <div
            className={`w-full mb-3 px-4 py-2.5 rounded-2xl border text-xs font-semibold shadow-2xl flex items-center space-x-2 animate-in fade-in slide-in-from-top-2 ${
              toastMsg.type === 'success'
                ? 'bg-blue-950/90 border-blue-500/50 text-blue-200'
                : toastMsg.type === 'error'
                ? 'bg-rose-950/90 border-rose-500/50 text-rose-200'
                : 'bg-[#10193d]/90 border-indigo-500/50 text-indigo-200'
            }`}
          >
            {toastMsg.type === 'success' ? (
              <Check className="w-4 h-4 text-blue-400 shrink-0" />
            ) : toastMsg.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-indigo-400 shrink-0" />
            )}
            <span className="flex-1">{toastMsg.text}</span>
          </div>
        )}

        {/* 3. Hero Zoya Voice Assistant Card (Exact match to screenshot) */}
        <div
          onClick={handleAssistantGreeting}
          className="w-full rounded-[26px] bg-[#0c163b]/70 backdrop-blur-xl border border-blue-500/35 p-4 flex items-center space-x-4 shadow-[0_0_30px_rgba(37,99,235,0.22)] mb-5 cursor-pointer active:scale-[0.99] transition-all group"
        >
          {/* Glowing Circular Hologram Orb with Audio Waveforms */}
          <div className="relative w-16 h-16 rounded-full p-[2.5px] bg-gradient-to-tr from-blue-600 via-indigo-500 to-fuchsia-500 shadow-[0_0_20px_rgba(59,130,246,0.6)] shrink-0 group-hover:scale-105 transition-transform">
            <div className="w-full h-full rounded-full bg-[#080d28] flex items-center justify-center space-x-1 overflow-hidden relative">
              {/* Pulsing Core */}
              <div className="absolute inset-0 bg-gradient-to-br from-blue-500/20 to-purple-600/30 rounded-full" />
              {/* 5 Audio Soundwave Bars */}
              <span className="w-1 h-3.5 bg-white rounded-full animate-[pulse_1s_ease-in-out_infinite]" />
              <span className="w-1 h-6 bg-blue-300 rounded-full animate-[pulse_1.2s_ease-in-out_infinite]" />
              <span className="w-1 h-8 bg-white rounded-full animate-[pulse_0.8s_ease-in-out_infinite]" />
              <span className="w-1 h-5 bg-blue-300 rounded-full animate-[pulse_1.1s_ease-in-out_infinite]" />
              <span className="w-1 h-3 bg-white rounded-full animate-[pulse_0.9s_ease-in-out_infinite]" />
            </div>
          </div>

          {/* Title & Slogans */}
          <div className="flex-1">
            <h2 className="text-xl font-extrabold text-white tracking-wide flex items-center gap-1.5">
              <span>Zoya</span>
              {isGreeting && <Sparkles className="w-4 h-4 text-cyan-300 animate-spin" />}
            </h2>
            <p className="text-xs text-blue-200/90 font-medium">AI Voice Assistant</p>
            <p className="text-[11px] text-white/50 tracking-wide mt-1">
              Smarter • Faster • Always With You
            </p>
          </div>
        </div>

        {/* 3B. Lifetime Pro ₹499 Membership Card */}
        {onOpenProUpgrade && (
          <div
            role="button"
            tabIndex={0}
            onClick={() => onOpenProUpgrade()}
            onKeyDown={(e) => handleRowKeyDown(e, () => onOpenProUpgrade())}
            className={`w-full rounded-[24px] p-4 mb-5 border flex items-center justify-between transition-all cursor-pointer active:scale-[0.99] ${
              isPro
                ? 'bg-emerald-500/10 border-emerald-400/35'
                : proStatus?.latestPayment?.status === 'Pending'
                ? 'bg-amber-500/10 border-amber-400/40'
                : 'bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-transparent border-amber-400/45 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center space-x-3.5">
              <div
                className={`w-10 h-10 rounded-full border flex items-center justify-center shrink-0 ${
                  isPro
                    ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                    : 'bg-amber-400/20 border-amber-400/40 text-amber-300'
                }`}
              >
                {isPro ? (
                  <Crown className="w-5 h-5" />
                ) : proStatus?.latestPayment?.status === 'Pending' ? (
                  <Clock className="w-5 h-5" />
                ) : (
                  <Lock className="w-5 h-5" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  {isPro
                    ? 'Lifetime Pro Active'
                    : proStatus?.latestPayment?.status === 'Pending'
                    ? 'Pro Payment Pending Approval'
                    : 'Unlock Lifetime Pro — ₹499'}
                </h3>
                <p className="text-xs text-white/65">
                  {isPro
                    ? 'બધા Pro વોઇસ, થીમ અને ફીચર્સ અનલૉક છે'
                    : proStatus?.latestPayment?.status === 'Pending'
                    ? `UTR: ${proStatus.latestPayment.utr} · Admin મંજૂરી બાકી`
                    : 'Pay ₹499 UPI · Submit UTR · Admin Approval'}
                </p>
              </div>
            </div>
            <span
              className={`text-xs font-bold shrink-0 ${
                isPro
                  ? 'text-emerald-300'
                  : proStatus?.latestPayment?.status === 'Pending'
                  ? 'text-amber-300'
                  : 'text-amber-300'
              }`}
            >
              {isPro
                ? 'Active ✓'
                : proStatus?.latestPayment?.status === 'Pending'
                ? 'Check'
                : 'Upgrade'}
            </span>
          </div>
        )}

        {/* 4. Section 1: General Settings Grouped Card (4 Rows) */}
        <div className="w-full rounded-[24px] bg-[#0c1435]/70 backdrop-blur-xl border border-blue-500/25 overflow-hidden shadow-lg mb-5 divide-y divide-blue-500/15">
          {/* Row 1: Notifications */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setIsNotificationsModalOpen(true)}
            onKeyDown={(e) => handleRowKeyDown(e, () => setIsNotificationsModalOpen(true))}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] focus:outline-none focus:bg-white/[0.06] transition-colors cursor-pointer group"
          >
            <div className="flex items-center space-x-3.5">
              <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)] group-hover:scale-105 transition-transform">
                <Bell className="w-5 h-5 text-blue-300" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">Notifications</h3>
                <p className="text-xs text-white/50">Sound, vibration, alerts</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/60 group-hover:text-white transition-colors" />
          </div>

          {/* Row 2: Sound & Vibration (Interactive Toggle) */}
          <div className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] transition-colors">
            <div className="flex items-center space-x-3.5">
              <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)]">
                {soundVibration ? (
                  <Volume2 className="w-5 h-5 text-blue-300" />
                ) : (
                  <VolumeX className="w-5 h-5 text-white/60" />
                )}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">Sound & Vibration</h3>
                <p className="text-xs text-white/50">Voice, music, system</p>
              </div>
            </div>

            {/* Toggle Switch matching screenshot */}
            <button
              onClick={handleToggleSoundVibration}
              className={`w-12 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer flex items-center ${
                soundVibration
                  ? 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_0_10px_rgba(59,130,246,0.5)]'
                  : 'bg-white/15'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                  soundVibration ? 'translate-x-6' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Row 3: Auto Start */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setIsAutoStartModalOpen(true)}
            onKeyDown={(e) => handleRowKeyDown(e, () => setIsAutoStartModalOpen(true))}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] focus:outline-none focus:bg-white/[0.06] transition-colors cursor-pointer group"
          >
            <div className="flex items-center space-x-3.5">
              <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)] group-hover:scale-105 transition-transform">
                <Play className="w-4 h-4 fill-current text-blue-300 ml-0.5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">Auto Start</h3>
                <p className="text-xs text-white/50">Start with device</p>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="text-xs text-white/50 font-medium">Start with device</span>
              <ChevronRight className="w-5 h-5 text-white/60 group-hover:text-white transition-colors" />
            </div>
          </div>

          {/* Row 4: Storage */}
          <div
            role="button"
            tabIndex={0}
            onClick={() => setIsStorageModalOpen(true)}
            onKeyDown={(e) => handleRowKeyDown(e, () => setIsStorageModalOpen(true))}
            className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] focus:outline-none focus:bg-white/[0.06] transition-colors cursor-pointer group"
          >
            <div className="flex items-center space-x-3.5">
              <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)] group-hover:scale-105 transition-transform">
                <Database className="w-5 h-5 text-blue-300" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white tracking-wide">Storage</h3>
                <p className="text-xs text-white/50">{storageUsed} used</p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-white/60 group-hover:text-white transition-colors" />
          </div>
        </div>

        {/* 5. Section 2: App Settings Header & Grouped Card (3 Rows) */}
        <div className="w-full mb-5">
          <h3 className="text-xs font-semibold text-blue-300/90 uppercase tracking-wider mb-2 px-1">
            App Settings
          </h3>

          <div className="w-full rounded-[24px] bg-[#0c1435]/70 backdrop-blur-xl border border-blue-500/25 overflow-hidden shadow-lg divide-y divide-blue-500/15">
            {/* Row 1: Language */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsLanguageModalOpen(true)}
              onKeyDown={(e) => handleRowKeyDown(e, () => setIsLanguageModalOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] focus:outline-none focus:bg-white/[0.06] transition-colors cursor-pointer group"
            >
              <div className="flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)] group-hover:scale-105 transition-transform">
                  <Globe className="w-5 h-5 text-blue-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">Language</h3>
                  <p className="text-xs text-white/50">{selectedLanguage}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white/60 group-hover:text-white transition-colors" />
            </div>

            {/* Row 2: Theme */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsThemeModalOpen(true)}
              onKeyDown={(e) => handleRowKeyDown(e, () => setIsThemeModalOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] focus:outline-none focus:bg-white/[0.06] transition-colors cursor-pointer group"
            >
              <div className="flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)] group-hover:scale-105 transition-transform">
                  <Palette className="w-5 h-5 text-blue-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">Theme</h3>
                  <p className="text-xs text-white/50">{selectedTheme}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white/60 group-hover:text-white transition-colors" />
            </div>

            {/* Row 3: Animation Intensity */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsAnimationModalOpen(true)}
              onKeyDown={(e) => handleRowKeyDown(e, () => setIsAnimationModalOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] focus:outline-none focus:bg-white/[0.06] transition-colors cursor-pointer group"
            >
              <div className="flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)] group-hover:scale-105 transition-transform">
                  <Sparkles className="w-5 h-5 text-blue-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">Animation Intensity</h3>
                  <p className="text-xs text-white/50">{animationIntensity}</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white/60 group-hover:text-white transition-colors" />
            </div>
          </div>
        </div>

        {/* 6. Section 3: Privacy & Security Header & Grouped Card (3 Rows) */}
        <div className="w-full mb-5">
          <h3 className="text-xs font-semibold text-blue-300/90 uppercase tracking-wider mb-2 px-1">
            Privacy & Security
          </h3>

          <div className="w-full rounded-[24px] bg-[#0c1435]/70 backdrop-blur-xl border border-blue-500/25 overflow-hidden shadow-lg divide-y divide-blue-500/15">
            {/* Row 1: Privacy Settings */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsPrivacyModalOpen(true)}
              onKeyDown={(e) => handleRowKeyDown(e, () => setIsPrivacyModalOpen(true))}
              className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] focus:outline-none focus:bg-white/[0.06] transition-colors cursor-pointer group"
            >
              <div className="flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)] group-hover:scale-105 transition-transform">
                  <ShieldCheck className="w-5 h-5 text-blue-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">Privacy Settings</h3>
                  <p className="text-xs text-white/50">Permissions, data</p>
                </div>
              </div>
              <ChevronRight className="w-5 h-5 text-white/60 group-hover:text-white transition-colors" />
            </div>

            {/* Row 2: App Lock (Interactive Toggle) */}
            <div className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] transition-colors">
              <div className="flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)]">
                  <Lock className="w-5 h-5 text-blue-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">App Lock</h3>
                  <p className="text-xs text-white/50">
                    {appLockEnabled ? 'Protected with 4-Digit PIN' : 'Secure your app'}
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                {appLockEnabled && onTriggerAppLock && (
                  <button
                    onClick={onTriggerAppLock}
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/40 hover:bg-blue-500/30 transition-all cursor-pointer"
                  >
                    Lock Now
                  </button>
                )}
                {/* Toggle Switch */}
                <button
                  onClick={handleToggleAppLock}
                  className={`w-12 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer flex items-center ${
                    appLockEnabled
                      ? 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_0_10px_rgba(59,130,246,0.5)]'
                      : 'bg-white/15'
                  }`}
                >
                  <div
                    className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                      appLockEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Row 3: Biometric Login (Interactive Toggle) */}
            <div className="w-full px-4 py-3.5 flex items-center justify-between hover:bg-white/[0.03] transition-colors">
              <div className="flex items-center space-x-3.5">
                <div className="w-10 h-10 rounded-full bg-blue-600/20 border border-blue-500/40 text-blue-300 flex items-center justify-center shrink-0 shadow-[0_0_12px_rgba(59,130,246,0.25)]">
                  <Fingerprint className="w-5 h-5 text-blue-300" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white tracking-wide">Biometric Login</h3>
                  <p className="text-xs text-white/50">Use fingerprint or face</p>
                </div>
              </div>

              {/* Toggle Switch matching screenshot */}
              <button
                onClick={handleToggleBiometricLogin}
                className={`w-12 h-6 rounded-full transition-colors relative p-0.5 cursor-pointer flex items-center ${
                  biometricLoginEnabled
                    ? 'bg-gradient-to-r from-blue-600 to-indigo-600 shadow-[0_0_10px_rgba(59,130,246,0.5)]'
                    : 'bg-white/15'
                }`}
              >
                <div
                  className={`w-5 h-5 rounded-full bg-white shadow-md transform transition-transform duration-200 ${
                    biometricLoginEnabled ? 'translate-x-6' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* 7. Discreet Super Admin Clearance & Logout Card */}
        <div className="w-full space-y-2.5 mb-6">
          <div
            role="button"
            tabIndex={0}
            onClick={() => setIsAdminOpen(true)}
            onKeyDown={(e) => handleRowKeyDown(e, () => setIsAdminOpen(true))}
            className="w-full rounded-2xl bg-gradient-to-r from-blue-950/40 to-indigo-950/40 border border-blue-500/30 p-3.5 flex items-center justify-between shadow-lg hover:border-blue-400/60 focus:outline-none focus:ring-2 focus:ring-blue-400 transition-all cursor-pointer group active:scale-[0.99]"
          >
            <div className="flex items-center space-x-3">
              <div className="w-9 h-9 rounded-xl bg-blue-600/30 border border-blue-400/40 flex items-center justify-center shadow-[0_0_12px_rgba(59,130,246,0.3)]">
                <ShieldCheck className="w-5 h-5 text-blue-300 group-hover:scale-110 transition-transform" />
              </div>
              <div>
                <div className="flex items-center space-x-1.5">
                  <h3 className="text-xs font-bold text-white group-hover:text-blue-300 transition-colors">
                    Admin Console • Kali Super Admin
                  </h3>
                  <span className="text-[9px] font-mono font-bold px-1.5 py-0.2 rounded-full bg-blue-500/30 text-blue-200 border border-blue-400/30">
                    6 PILLARS
                  </span>
                </div>
                <p className="text-[11px] text-white/50">Manage Users, RBAC, Payments & Broadcast</p>
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-blue-400 group-hover:text-white transition-colors" />
          </div>

          <button
            onClick={onLogout}
            className="w-full py-2.5 rounded-2xl bg-white/[0.03] hover:bg-rose-500/10 border border-white/10 hover:border-rose-500/30 text-white/60 hover:text-rose-300 text-xs font-semibold flex items-center justify-center space-x-1.5 transition-all cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Log Out Account ({currentUser.name || 'User'})</span>
          </button>
        </div>

        {/* Business & Support Details */}
        <div className="w-full text-center text-[11px] text-white/60 space-y-1 mb-4 px-2">
          <p className="font-semibold text-white/80">Zoya AI Assistant • Shaktisinh Padhiyar</p>
          <p>Ahmedabad, Gujarat, India - 380006</p>
          <p>
            <a
              href="mailto:shaktisinhpadhiyar771@gmail.com"
              className="text-cyan-300 hover:text-cyan-200 underline underline-offset-2"
            >
              shaktisinhpadhiyar771@gmail.com
            </a>
          </p>
        </div>

        {/* Generous bottom clearance spacer above fixed bottom navigation bar */}
        <div className="h-28 w-full shrink-0" />
      </div>

      {/* 8. Fixed Bottom Navigation Bar matching screenshot */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#070919]/95 backdrop-blur-2xl border-t border-[#141f47] py-2 px-6 flex items-center justify-around max-w-md mx-auto">
        {/* Tab 1: Home */}
        <button
          onClick={onNavigateHome}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white transition-colors cursor-pointer group"
        >
          <Home className="w-5 h-5 group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-medium tracking-tight">Home</span>
        </button>

        {/* Tab 2: Chat */}
        <button
          onClick={onNavigateChat}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white transition-colors cursor-pointer group"
        >
          <MessageCircle className="w-5 h-5 group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-medium tracking-tight">Chat</span>
        </button>

        {/* Tab 3: Explore */}
        <button
          onClick={onNavigateExplore}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white transition-colors cursor-pointer group"
        >
          <Compass className="w-5 h-5 group-hover:scale-110 transition-transform" />
          <span className="text-[11px] font-medium tracking-tight">Explore</span>
        </button>

        {/* Tab 4: Settings (Active in purple glow matching screenshot) */}
        <button className="flex flex-col items-center space-y-1 text-[#8b5cf6] cursor-pointer">
          <SettingsIcon className="w-5 h-5 drop-shadow-[0_0_10px_rgba(139,92,246,0.8)]" />
          <span className="text-[11px] font-bold tracking-tight text-[#8b5cf6]">Settings</span>
        </button>
      </nav>

      {/* =========================================================
          MODALS & FUNCTIONAL SHEETS FOR ALL SETTINGS
      ========================================================== */}

      {/* MODAL 1: NOTIFICATIONS SETTINGS */}
      {isNotificationsModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#0c1538] border border-blue-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-500/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                  <Bell className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Notifications (નોટિફિકેશન્સ)</h3>
              </div>
              <button
                onClick={() => setIsNotificationsModalOpen(false)}
                className="text-white/60 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-xs font-semibold text-white">Push Notifications</p>
                  <p className="text-[11px] text-white/50">Allow in-app and background alerts</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifPush}
                  onChange={(e) => setNotifPush(e.target.checked)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-xs font-semibold text-white">Sound Alerts</p>
                  <p className="text-[11px] text-white/50">Play chime when Zoya alerts you</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifSound}
                  onChange={(e) => setNotifSound(e.target.checked)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-xs font-semibold text-white">Vibration Haptics</p>
                  <p className="text-[11px] text-white/50">Vibrate on message or trigger</p>
                </div>
                <input
                  type="checkbox"
                  checked={notifVibrate}
                  onChange={(e) => setNotifVibrate(e.target.checked)}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </div>
            </div>

            <div className="pt-2 flex flex-col space-y-2">
              <button
                onClick={handleSendTestNotification}
                className="w-full py-2.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>ટેસ્ટ નોટિફિકેશન મોકલો (Send Test Alert)</span>
              </button>
              <button
                onClick={() => setIsNotificationsModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer shadow-lg shadow-blue-600/30"
              >
                સેવ કરો (Done)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: AUTO START SETTINGS */}
      {isAutoStartModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#0c1538] border border-blue-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-500/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                  <Play className="w-4 h-4 fill-current ml-0.5" />
                </div>
                <h3 className="text-sm font-bold text-white">Auto Start (ઓટો સ્ટાર્ટ)</h3>
              </div>
              <button onClick={() => setIsAutoStartModalOpen(false)} className="text-white/60 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between py-1">
                <div>
                  <p className="text-xs font-semibold text-white">Quick Start Preference</p>
                  <p className="text-[11px] text-white/50">Save your preference for faster session launch</p>
                </div>
                <input
                  type="checkbox"
                  checked={autoStartEnabled}
                  onChange={(e) => {
                    setAutoStartEnabled(e.target.checked);
                    localStorage.setItem('zoya_auto_start', String(e.target.checked));
                  }}
                  className="w-4 h-4 accent-blue-500 cursor-pointer"
                />
              </div>

              <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-200">
                <p className="font-semibold mb-0.5">Browser Limitation Note</p>
                <p className="text-[11px] text-white/60">
                  Web browsers cannot auto-launch apps on device boot or listen in the background when the screen is off.
                </p>
              </div>
            </div>

            <button
              onClick={() => {
                setIsAutoStartModalOpen(false);
                showToast('Auto Start સેટિંગ્સ સેવ થઈ ગયા!');
              }}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer shadow-lg shadow-blue-600/30"
            >
              સાચવો (Save)
            </button>
          </div>
        </div>
      )}

      {/* MODAL 3: STORAGE & CACHE SETTINGS */}
      {isStorageModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#0c1538] border border-blue-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-500/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                  <Database className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Storage Manager (સ્ટોરેજ)</h3>
              </div>
              <button onClick={() => setIsStorageModalOpen(false)} className="text-white/60 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Actual Browser Storage Summary */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs">
                <span className="font-bold text-white">Browser Storage Used: {storageUsed}</span>
                <span className="text-white/50">LocalStorage</span>
              </div>
              <p className="text-[11px] text-white/60 leading-relaxed">
                This shows the actual size of preferences and session settings saved in your browser.
                Live voice audio is not stored permanently on your device.
              </p>
            </div>

            <div className="pt-2 space-y-2">
              <button
                onClick={handleClearCache}
                className="w-full py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Refresh Browser Cache Info</span>
              </button>

              <button
                onClick={() => setIsStorageModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-bold transition-all cursor-pointer"
              >
                બંધ કરો (Close)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: LANGUAGE SELECTOR */}
      {isLanguageModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#0c1538] border border-blue-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-500/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                  <Globe className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Select Language (ભાષા પસંદ કરો)</h3>
              </div>
              <button onClick={() => setIsLanguageModalOpen(false)} className="text-white/60 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {[
                { id: 'English (IN)', title: 'English (IN)', subtitle: 'Indian English natural voice' },
                { id: 'Hindi (India)', title: 'Hindi (India)', subtitle: 'हिन्दी - नेचुरल और चुलबुली आवाज़' },
                { id: 'Gujarati', title: 'Gujarati (ગુજરાતી)', subtitle: 'ગુજરાતી - માતૃભાષામાં વાતચીત' },
                { id: 'Hinglish', title: 'Hinglish', subtitle: 'Bollywood Hindi + English mix' },
              ].map((lang) => (
                <button
                  key={lang.id}
                  onClick={() => {
                    setSelectedLanguage(lang.id);
                    localStorage.setItem('zoya_language', lang.id);
                    setIsLanguageModalOpen(false);
                    playFeedbackTone(700);
                    showToast(`Language set to ${lang.title}`);
                  }}
                  className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                    selectedLanguage === lang.id
                      ? 'bg-blue-600/25 border-blue-400 text-white shadow-md shadow-blue-600/20'
                      : 'bg-[#080e28] border-white/10 hover:border-white/20 text-white/80'
                  }`}
                >
                  <div>
                    <p className="text-xs font-bold text-white">{lang.title}</p>
                    <p className="text-[11px] text-white/50">{lang.subtitle}</p>
                  </div>
                  {selectedLanguage === lang.id && <Check className="w-4 h-4 text-blue-400" />}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: THEME SELECTOR */}
      {isThemeModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#0c1538] border border-blue-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-500/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                  <Palette className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Theme (થીમ પસંદ કરો)</h3>
              </div>
              <button onClick={() => setIsThemeModalOpen(false)} className="text-white/60 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: 'Dark', name: 'Neon Rose (Free)', color: 'from-pink-600 to-rose-700', moodKey: 'neon_rose' as ThemeMood, proOnly: false },
                { id: 'Cyber Blue', name: 'Cyber Cyan', color: 'from-cyan-400 to-blue-600', moodKey: 'cyber_cyan' as ThemeMood, proOnly: true },
                { id: 'Neon Violet', name: 'Neon Violet', color: 'from-fuchsia-500 to-purple-600', moodKey: 'electric_violet' as ThemeMood, proOnly: true },
                { id: 'Deep Obsidian', name: 'Deep Matrix', color: 'from-emerald-500 to-zinc-900', moodKey: 'emerald_matrix' as ThemeMood, proOnly: true },
              ].map((th) => {
                const locked = th.proOnly && !isPro;
                return (
                  <button
                    key={th.id}
                    onClick={() => {
                      if (locked && onOpenProUpgrade) {
                        setIsThemeModalOpen(false);
                        onOpenProUpgrade(`Theme: ${th.name}`);
                        return;
                      }
                      setSelectedTheme(th.id);
                      localStorage.setItem('zoya_theme_name', th.id);
                      onSelectMood(th.moodKey);
                      setIsThemeModalOpen(false);
                      playFeedbackTone(800);
                      showToast(`Theme changed to ${th.name}`);
                    }}
                    className={`p-3 rounded-2xl border text-left space-y-2 transition-all cursor-pointer ${
                      selectedTheme === th.id
                        ? 'bg-blue-600/25 border-blue-400 shadow-md shadow-blue-600/20'
                        : locked
                        ? 'bg-[#080e28] border-amber-400/25 hover:border-amber-400/50'
                        : 'bg-[#080e28] border-white/10 hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className={`w-6 h-6 rounded-full bg-gradient-to-tr ${th.color} shadow`} />
                      {locked && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                    </div>
                    <p className="text-xs font-bold text-white">{th.name}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: ANIMATION INTENSITY */}
      {isAnimationModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#0c1538] border border-blue-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-500/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                  <Sparkles className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Animation Intensity (એનિમેશન)</h3>
              </div>
              <button onClick={() => setIsAnimationModalOpen(false)} className="text-white/60 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              {[
                { id: 'High', title: 'High (60 FPS)', desc: 'Smooth particle waves, neon glow reflections', proOnly: true },
                { id: 'Medium', title: 'Medium (Balanced)', desc: 'Balanced transitions and smooth pulsing', proOnly: false },
                { id: 'Low', title: 'Low (Battery Saver)', desc: 'Minimal static animations to conserve battery', proOnly: false },
              ].map((item) => {
                const locked = item.proOnly && !isPro;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (locked && onOpenProUpgrade) {
                        setIsAnimationModalOpen(false);
                        onOpenProUpgrade(item.title);
                        return;
                      }
                      setAnimationIntensity(item.id as any);
                      localStorage.setItem('zoya_anim_intensity', item.id);
                      setIsAnimationModalOpen(false);
                      playFeedbackTone(750);
                      showToast(`Animation intensity set to ${item.id}`);
                    }}
                    className={`w-full p-3 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                      animationIntensity === item.id
                        ? 'bg-blue-600/25 border-blue-400 text-white shadow-md shadow-blue-600/20'
                        : locked
                        ? 'bg-[#080e28] border-amber-400/25 hover:border-amber-400/50 text-white/80'
                        : 'bg-[#080e28] border-white/10 hover:border-white/20 text-white/80'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold text-white flex items-center gap-1.5">
                        <span>{item.title}</span>
                        {locked && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                      </p>
                      <p className="text-[11px] text-white/50">{item.desc}</p>
                    </div>
                    {locked ? (
                      <span className="text-[11px] font-bold text-amber-300">Pro ₹499</span>
                    ) : (
                      animationIntensity === item.id && <Check className="w-4 h-4 text-blue-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7: PRIVACY & PERMISSIONS */}
      {isPrivacyModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-3xl bg-[#0c1538] border border-blue-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-500/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Privacy & Permissions (પ્રાઇવેસી)</h3>
              </div>
              <button onClick={() => setIsPrivacyModalOpen(false)} className="text-white/60 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <div className="p-3 rounded-2xl bg-[#080e28] border border-white/10 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-white">Microphone Access</p>
                  <p className="text-[11px] text-white/50">Required for live voice conversation</p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  ACTIVE
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#080e28] border border-white/10 flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold text-white">Face Login Features</p>
                  <p className="text-[11px] text-white/50">Only numeric feature codes stored on server (no raw photo)</p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/30">
                  HASH ONLY
                </span>
              </div>

              <div className="p-3 rounded-2xl bg-[#080e28] border border-white/10">
                <p className="text-xs font-semibold text-white mb-1">Audio Retention Policy</p>
                <p className="text-[11px] text-white/50">
                  Audio buffers are automatically discarded after live response synthesis.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col space-y-2">
              {onOpenPrivacyPolicy && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPrivacyModalOpen(false);
                    onOpenPrivacyPolicy();
                  }}
                  className="w-full py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 text-cyan-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Read Full Privacy Policy</span>
                </button>
              )}

              {onOpenTerms && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPrivacyModalOpen(false);
                    onOpenTerms();
                  }}
                  className="w-full py-2.5 rounded-xl bg-purple-500/15 hover:bg-purple-500/25 border border-purple-400/35 text-purple-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  <Info className="w-3.5 h-3.5" />
                  <span>Read Terms &amp; Conditions</span>
                </button>
              )}

              {onOpenCookiesPolicy && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPrivacyModalOpen(false);
                    onOpenCookiesPolicy();
                  }}
                  className="w-full py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/35 text-amber-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  <Database className="w-3.5 h-3.5" />
                  <span>Read Cookies Policy</span>
                </button>
              )}

              {onOpenRefundPolicy && (
                <button
                  type="button"
                  onClick={() => {
                    setIsPrivacyModalOpen(false);
                    onOpenRefundPolicy();
                  }}
                  className="w-full py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/35 text-emerald-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Read Refund Policy</span>
                </button>
              )}

              <button
                type="button"
                disabled={isClearingVoiceData}
                onClick={async () => {
                  setIsClearingVoiceData(true);
                  try {
                    await deleteVoiceAndSessionData(currentUser.uid);
                    setStorageUsed(getActualStorageLabel());
                    showToast(
                      'લોકલ વોઇસ સેટિંગ્સ અને સેવ થયેલો સેશન ડેટા સાફ થઈ ગયો છે. (સર્વર પર ઓડિયો રેકોર્ડિંગ સેવ થતું નથી.)'
                    );
                    setIsPrivacyModalOpen(false);
                  } catch {
                    showToast('ડેટા સાફ કરતી વખતે સમસ્યા આવી. ફરી પ્રયાસ કરો.', 'error');
                  } finally {
                    setIsClearingVoiceData(false);
                  }
                }}
                className="w-full py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-200 text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>
                  {isClearingVoiceData
                    ? 'સાફ થઈ રહ્યું છે...'
                    : 'લોકલ સેશન અને વોઇસ સેટિંગ્સ સાફ કરો (Clear Voice & Session Data)'}
                </span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setIsPrivacyModalOpen(false);
                  setDeletePassword('');
                  setDeleteConsentChecked(false);
                  setDeleteError(null);
                  setIsDeleteAccountModalOpen(true);
                }}
                className="w-full py-2.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-300 text-xs font-bold transition-all cursor-pointer flex items-center justify-center space-x-1.5"
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>મારું એકાઉન્ટ કાયમ માટે ડિલીટ કરો (Delete My Account)</span>
              </button>

              <button
                onClick={() => setIsPrivacyModalOpen(false)}
                className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all cursor-pointer shadow-lg shadow-blue-600/30"
              >
                પૂર્ણ કરો (Done)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 7B: DELETE ACCOUNT & WITHDRAW CONSENT */}
      {isDeleteAccountModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm max-h-[90vh] overflow-y-auto rounded-3xl bg-[#10132e] border border-rose-500/50 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-rose-500/25">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-rose-600/20 border border-rose-500/40 flex items-center justify-center text-rose-300">
                  <AlertTriangle className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Delete Account (એકાઉન્ટ ડિલીટ કરો)</h3>
              </div>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setIsDeleteAccountModalOpen(false)}
                className="text-white/60 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2.5 text-xs text-white/80 leading-relaxed">
              <p>
                આ કરવાથી તમારું એકાઉન્ટ (<span className="font-semibold text-white">{currentUser.email}</span>),
                Face ID ફીચર કોડ્સ, ઉંમર/મંજૂરીની વિગત, Firestore પ્રોફાઇલ અને લોકલ બ્રાઉઝર ડેટા
                <span className="text-rose-300 font-semibold"> કાયમ માટે ડિલીટ</span> થઈ જશે.
              </p>
              <p className="text-[11px] text-white/60">
                DPDP Act મુજબ તમારી આપેલી બધી મંજૂરીઓ પણ પાછી ખેંચાઈ જશે. આ ક્રિયા પાછી ફેરવી શકાશે નહીં.
              </p>
            </div>

            {currentUser.authProvider === 'password' && (
              <div className="space-y-1.5">
                <label
                  htmlFor="delete-account-password"
                  className="block text-[11px] font-semibold text-white/80"
                >
                  ઓળખ ચકાસવા તમારો હાલનો પાસવર્ડ દાખલ કરો
                </label>
                <input
                  id="delete-account-password"
                  type="password"
                  value={deletePassword}
                  onChange={(e) => {
                    setDeletePassword(e.target.value);
                    setDeleteError(null);
                  }}
                  placeholder="હાલનો પાસવર્ડ"
                  autoComplete="current-password"
                  aria-label="Current password to confirm account deletion"
                  className="w-full px-3 py-2.5 rounded-xl bg-[#080e28] border border-white/15 text-xs text-white placeholder-white/55 focus:outline-none focus:border-rose-400"
                />
              </div>
            )}

            <label className="flex items-start space-x-2.5 text-[11px] text-white/80 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={deleteConsentChecked}
                onChange={(e) => {
                  setDeleteConsentChecked(e.target.checked);
                  setDeleteError(null);
                }}
                className="mt-0.5 accent-rose-500 w-4 h-4 shrink-0"
              />
              <span>
                હું સમજું છું કે મારું એકાઉન્ટ અને બધો ડેટા કાયમ માટે ડિલીટ થશે અને હું મારી મંજૂરી પાછી ખેંચું છું.
              </span>
            </label>

            {deleteError && (
              <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-[11px] text-rose-200">
                {deleteError}
              </div>
            )}

            <div className="flex items-center space-x-2 pt-1">
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={() => setIsDeleteAccountModalOpen(false)}
                className="flex-1 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-all cursor-pointer disabled:opacity-50"
              >
                રદ કરો (Cancel)
              </button>
              <button
                type="button"
                disabled={isDeletingAccount}
                onClick={async () => {
                  if (!deleteConsentChecked) {
                    setDeleteError('કૃપા કરીને ઉપરનું કન્ફર્મેશન ચેકબોક્સ ટીક કરો.');
                    return;
                  }
                  if (currentUser.authProvider === 'password' && !deletePassword.trim()) {
                    setDeleteError('કૃપા કરીને તમારો હાલનો પાસવર્ડ દાખલ કરો.');
                    return;
                  }
                  setDeleteError(null);
                  setIsDeletingAccount(true);
                  try {
                    await deleteCurrentUserAccount(currentUser, {
                      password: deletePassword || undefined,
                    });
                    setIsDeleteAccountModalOpen(false);
                    if (onAccountDeleted) {
                      onAccountDeleted();
                    } else {
                      onLogout();
                    }
                  } catch (err: any) {
                    setDeleteError(
                      err?.message || 'એકાઉન્ટ ડિલીટ થઈ શક્યું નથી. કૃપા કરીને ફરી પ્રયાસ કરો.'
                    );
                  } finally {
                    setIsDeletingAccount(false);
                  }
                }}
                className="flex-1 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all cursor-pointer disabled:opacity-50"
              >
                {isDeletingAccount ? 'ડિલીટ થઈ રહ્યું છે...' : 'કાયમ માટે ડિલીટ કરો'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 8: APP LOCK PIN SETUP */}
      {isPinSetupModalOpen && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in">
          <div className="w-full max-w-sm rounded-3xl bg-[#0c1538] border border-blue-500/40 p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-blue-500/20">
              <div className="flex items-center space-x-2.5">
                <div className="w-8 h-8 rounded-full bg-blue-600/20 border border-blue-500/40 flex items-center justify-center text-blue-300">
                  <Lock className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-bold text-white">Setup App Lock (પાસકોડ સેટ કરો)</h3>
              </div>
              <button onClick={() => setIsPinSetupModalOpen(false)} className="text-white/60 hover:text-white p-1">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="text-center space-y-2">
              <p className="text-xs text-white/80">
                {pinStep === 'create'
                  ? 'તમારો નવો 4-અંકનો પાસકોડ દાખલ કરો (Enter 4-digit PIN)'
                  : 'ખાતરી કરવા માટે પાસકોડ ફરી દાખલ કરો (Confirm PIN)'}
              </p>

              {/* PIN Dots */}
              <div className="flex items-center justify-center space-x-3 py-2">
                {[0, 1, 2, 3].map((idx) => {
                  const currentStr = pinStep === 'create' ? newPin : confirmPin;
                  const isFilled = currentStr.length > idx;
                  return (
                    <div
                      key={idx}
                      className={`w-3.5 h-3.5 rounded-full transition-all ${
                        isFilled
                          ? 'bg-blue-400 shadow-[0_0_10px_rgba(96,165,250,0.8)] scale-110'
                          : 'bg-white/10 border border-white/20'
                      }`}
                    />
                  );
                })}
              </div>

              {pinError && <p className="text-xs text-rose-400 font-medium">{pinError}</p>}
            </div>

            {/* In-Modal Keypad */}
            <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
                <button
                  key={digit}
                  onClick={() => {
                    if (pinStep === 'create') {
                      if (newPin.length < 4) {
                        const next = newPin + digit;
                        setNewPin(next);
                        if (next.length === 4) {
                          setPinStep('confirm');
                        }
                      }
                    } else {
                      if (confirmPin.length < 4) {
                        const next = confirmPin + digit;
                        setConfirmPin(next);
                        if (next.length === 4) {
                          if (next === newPin) {
                            handleSavePin(next);
                          } else {
                            setPinError('પાસકોડ મેળ ખાતો નથી! ફરી પ્રયાસ કરો.');
                            setConfirmPin('');
                          }
                        }
                      }
                    }
                  }}
                  className="h-12 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] active:scale-95 text-base font-bold text-white transition-all flex items-center justify-center"
                >
                  {digit}
                </button>
              ))}

              <button
                onClick={() => {
                  if (pinStep === 'create') setNewPin('');
                  else setConfirmPin('');
                }}
                className="h-12 rounded-xl bg-white/[0.03] text-xs text-white/50 hover:text-white flex items-center justify-center"
              >
                Clear
              </button>

              <button
                onClick={() => {
                  if (pinStep === 'create') {
                    if (newPin.length < 4) {
                      const next = newPin + '0';
                      setNewPin(next);
                      if (next.length === 4) setPinStep('confirm');
                    }
                  } else {
                    if (confirmPin.length < 4) {
                      const next = confirmPin + '0';
                      setConfirmPin(next);
                      if (next.length === 4) {
                        if (next === newPin) handleSavePin(next);
                        else {
                          setPinError('પાસકોડ મેળ ખાતો નથી! ફરી પ્રયાસ કરો.');
                          setConfirmPin('');
                        }
                      }
                    }
                  }
                }}
                className="h-12 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] active:scale-95 text-base font-bold text-white transition-all flex items-center justify-center"
              >
                0
              </button>

              <button
                onClick={() => {
                  if (pinStep === 'create') setNewPin(newPin.slice(0, -1));
                  else setConfirmPin(confirmPin.slice(0, -1));
                }}
                className="h-12 rounded-xl bg-white/[0.05] text-xs text-white/70 hover:text-white flex items-center justify-center"
              >
                Del
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
