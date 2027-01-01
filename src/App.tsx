import React, { useState, useEffect, useRef } from 'react';
import {
  LiveSession,
  SessionState,
  ThemeMood,
  ToolCallEvent,
} from './services/liveSession';
import { HologramOrb } from './components/HologramOrb';
import { StatusHud } from './components/StatusHud';
import { SettingsDrawer } from './components/SettingsDrawer';
import { AuthPage } from './components/AuthPage';
import {
  auth,
  logoutUser,
  UserProfile,
  ProStatusResponse,
  fetchProStatus,
} from './lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import {
  Mic,
  MicOff,
  Power,
  Volume2,
  Sparkles,
  Clock,
  AlertCircle,
  RefreshCw,
  Loader2,
  Zap,
  Home as HomeIcon,
  MessageCircle,
  Compass,
  Settings as SettingsIcon,
  Phone,
} from 'lucide-react';
import { ProfileView } from './components/ProfileView';
import { ChatView } from './components/ChatView';
import { ExploreView } from './components/ExploreView';
import { AppLockScreen } from './components/AppLockScreen';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { TermsPage } from './components/TermsPage';
import { CookiesPolicyPage } from './components/CookiesPolicyPage';
import { RefundPolicyPage } from './components/RefundPolicyPage';
import { StorageNoticeBanner } from './components/StorageNoticeBanner';
import { ProUpgradeModal } from './components/ProUpgradeModal';
import { CallsModal } from './components/CallsModal';
import {
  IncomingCallData,
  IncomingCallOverlay,
} from './components/IncomingCallOverlay';
import {
  bulkSaveCallContacts,
  recordCallLog,
  resolveLocalContactFallback,
  triggerNativeDialer,
  VoiceCallTrigger,
} from './services/callsApi';
import {
  getNativeAndroidContacts,
  getWebFallbackUrlForApp,
  isNativeAndroidApk,
  nativeAnswerIncomingCall,
  nativeControlFlashlight,
  nativeControlMobileInternet,
  nativeControlWifi,
  nativeOpenAndroidApp,
  nativeRejectIncomingCall,
} from './services/androidBridge';

const SUGGESTED_PROMPTS = [
  'Flashlight on karo',
  'WhatsApp kholo',
  'Mummy ko call lagao',
  'Wi-Fi settings kholo',
  'Internet settings kholo',
  'Arey Zoya, aaj main kaisa lag raha hoon?',
  'YouTube khol do mere liye',
  '5 minute ka coffee timer lagao',
];

export default function App() {
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem('zoya_user');
      if (saved) {
        const parsed = JSON.parse(saved);
        // If profile was from Google Auth, never trust localStorage blindly across sessions/devices
        // Let Firebase onAuthStateChanged be the strict authority
        if (parsed.authProvider === 'google') {
          return null;
        }
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  });
  const [authLoading, setAuthLoading] = useState(true);

  const [state, setState] = useState<SessionState>('disconnected');
  const [mood, setMood] = useState<ThemeMood>('neon_rose');
  const [emotion, setEmotion] = useState<string | null>(null);
  const [userVolume, setUserVolume] = useState<number>(0);
  const [assistantVolume, setAssistantVolume] = useState<number>(0);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [activeTool, setActiveTool] = useState<ToolCallEvent | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [selectedVoice, setSelectedVoice] = useState<string>('Aoede');
  const [activeTimer, setActiveTimer] = useState<{
    seconds: number;
    title: string;
    remaining: number;
  } | null>(null);
  const [activePrompt, setActivePrompt] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'home' | 'chat' | 'explore' | 'settings'>('home');
  const [isAppLocked, setIsAppLocked] = useState<boolean>(() => {
    const lockEnabled = localStorage.getItem('zoya_app_lock_enabled') === 'true';
    const unlockedSession = sessionStorage.getItem('zoya_app_unlocked') === 'true';
    return lockEnabled && !unlockedSession;
  });
  const [proStatus, setProStatus] = useState<ProStatusResponse | null>(null);
  const [isProModalOpen, setIsProModalOpen] = useState(false);
  const [lockedFeatureLabel, setLockedFeatureLabel] = useState<string | null>(null);
  const [isCallsOpen, setIsCallsOpen] = useState(false);
  const [voiceCallTrigger, setVoiceCallTrigger] = useState<VoiceCallTrigger | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCallData | null>(null);
  const [incomingCallPhase, setIncomingCallPhase] = useState<'ringing' | 'answered'>('ringing');
  const [deviceNotice, setDeviceNotice] = useState<string | null>(null);
  const incomingCallRef = useRef<IncomingCallData | null>(null);

  const showDeviceNotice = (msg: string) => {
    setDeviceNotice(msg);
    setTimeout(() => {
      setDeviceNotice((curr) => (curr === msg ? null : curr));
    }, 4500);
  };

  useEffect(() => {
    incomingCallRef.current = incomingCall;
  }, [incomingCall]);

  const handleTriggerIncomingCall = (callerName: string, callerPhone: string) => {
    const next: IncomingCallData = {
      id: 'inc_' + Date.now(),
      callerName: callerName || 'Mummy',
      callerPhone: callerPhone || '+919876543210',
    };
    incomingCallRef.current = next;
    setIncomingCallPhase('ringing');
    setIncomingCall(next);
  };

  useEffect(() => {
    window.__onZoyaNativeIncomingCall = (callerName: string, callerPhone: string) => {
      handleTriggerIncomingCall(callerName || 'Incoming Call', callerPhone || '');
    };
    return () => {
      delete window.__onZoyaNativeIncomingCall;
    };
  }, []);

  const handleAnswerIncomingCall = () => {
    const current = incomingCallRef.current;
    if (!current) return;
    if (isNativeAndroidApk()) {
      nativeAnswerIncomingCall();
    }
    setIncomingCallPhase('answered');
    if (sessionRef.current?.getState() === 'disconnected') {
      sessionRef.current?.connect().catch(() => {});
    }
    recordCallLog({
      targetName: current.callerName,
      phoneNumber: current.callerPhone,
      type: 'phone',
      status: 'answered',
    }).catch(() => {});
  };

  const handleRejectIncomingCall = () => {
    const current = incomingCallRef.current;
    if (isNativeAndroidApk()) {
      nativeRejectIncomingCall();
    }
    if (current) {
      recordCallLog({
        targetName: current.callerName,
        phoneNumber: current.callerPhone,
        type: 'phone',
        status: 'rejected',
      }).catch(() => {});
    }
    incomingCallRef.current = null;
    setIncomingCall(null);
    setIncomingCallPhase('ringing');
  };

  const handleEndIncomingActiveCall = (durationSec: number) => {
    const current = incomingCallRef.current;
    if (current && durationSec > 0) {
      recordCallLog({
        targetName: current.callerName,
        phoneNumber: current.callerPhone,
        type: 'phone',
        status: 'completed',
        durationSec,
      }).catch(() => {});
    }
    incomingCallRef.current = null;
    setIncomingCall(null);
    setIncomingCallPhase('ringing');
  };

  const handleAskZoyaAnnounceIncoming = (callerName: string, callerPhone: string) => {
    if (
      sessionRef.current &&
      (sessionRef.current.getState() === 'listening' ||
        sessionRef.current.getState() === 'speaking')
    ) {
      sessionRef.current.sendTextPrompt(
        `[INCOMING_CALL] Incoming call from ${callerName} (${callerPhone}). Immediately announce in Hindi that ${callerName} is calling and ask if you should Answer or Cut the call.`
      );
    }
  };

  const isPro = Boolean(
    proStatus?.isPro ??
      (currentUser?.isPro || currentUser?.plan === 'Pro')
  );

  const openProUpgrade = (featureLabel?: string) => {
    setLockedFeatureLabel(featureLabel || null);
    setIsProModalOpen(true);
  };

  const [currentPath, setCurrentPath] = useState<string>(() => window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setCurrentPath(path);
  };

  const sessionRef = useRef<LiveSession | null>(null);

  // Sync Firebase Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        const profile: UserProfile = {
          uid: user.uid,
          name:
            user.displayName ||
            (user.email ? user.email.split('@')[0] : 'Zoya User'),
          email: user.email || '',
          photoURL: user.photoURL || undefined,
          authProvider: 'google',
        };
        setCurrentUser(profile);
        localStorage.setItem('zoya_user', JSON.stringify(profile));
      } else {
        const saved = localStorage.getItem('zoya_user');
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            // If the saved profile was google auth, but Firebase auth says no user is logged in:
            // Clear it so another device or session never inherits an unauthorized account!
            if (parsed.authProvider === 'google') {
              localStorage.removeItem('zoya_user');
              setCurrentUser(null);
            } else {
              setCurrentUser(parsed);
            }
          } catch {
            localStorage.removeItem('zoya_user');
            setCurrentUser(null);
          }
        } else {
          setCurrentUser(null);
        }
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Always sync live Pro entitlement from server when user logs in
  useEffect(() => {
    if (!currentUser) {
      setProStatus(null);
      return;
    }
    let active = true;
    fetchProStatus().then((status) => {
      if (!active || !status) return;
      setProStatus(status);
      setCurrentUser((prev) => {
        if (!prev) return prev;
        if (prev.isPro === status.isPro && prev.plan === status.plan) return prev;
        const updated = { ...prev, isPro: status.isPro, plan: status.plan };
        try {
          localStorage.setItem('zoya_user', JSON.stringify(updated));
        } catch {}
        return updated;
      });
      if (!status.isPro) {
        if (selectedVoice !== 'Aoede') {
          setSelectedVoice('Aoede');
          sessionRef.current?.setVoice('Aoede');
        }
        if (mood !== 'neon_rose') {
          setMood('neon_rose');
        }
      }
    });

    if (isNativeAndroidApk()) {
      const nativeContacts = getNativeAndroidContacts();
      if (nativeContacts.length > 0) {
        bulkSaveCallContacts(nativeContacts.slice(0, 300)).catch(() => {});
      }
    }

    return () => {
      active = false;
    };
  }, [currentUser?.uid, currentUser?.email]);

  const executeNativeDeviceTool = (name: string, args: any) => {
    if (name === 'controlFlashlight') {
      const mode = (args?.mode === 'on' || args?.mode === 'off' ? args.mode : 'toggle') as
        | 'on'
        | 'off'
        | 'toggle';
      const res = nativeControlFlashlight(mode);
      showDeviceNotice(res.message);
      return true;
    }
    if (name === 'controlWifi') {
      const mode = (args?.mode === 'on' || args?.mode === 'off' ? args.mode : 'settings') as
        | 'on'
        | 'off'
        | 'settings';
      const res = nativeControlWifi(mode);
      showDeviceNotice(res.message);
      return true;
    }
    if (name === 'controlMobileInternet') {
      const mode = (args?.mode === 'on' || args?.mode === 'off' ? args.mode : 'settings') as
        | 'on'
        | 'off'
        | 'settings';
      const res = nativeControlMobileInternet(mode);
      showDeviceNotice(res.message);
      return true;
    }
    if (name === 'openAndroidApp') {
      const appName = String(args?.appName || '').trim();
      if (!appName) return true;
      if (isNativeAndroidApk()) {
        const res = nativeOpenAndroidApp(appName);
        showDeviceNotice(res.message);
      } else {
        const fallbackUrl = getWebFallbackUrlForApp(appName);
        if (fallbackUrl) {
          try {
            window.open(fallbackUrl, '_blank', 'noopener,noreferrer');
            showDeviceNotice(`${appName} વેબ વર્ઝન ખોલ્યું (નેટિવ Android એપ APK માં ખૂલશે).`);
          } catch {}
        } else {
          showDeviceNotice(
            `"${appName}" જેવી નેટિવ ફોન એપ ખોલવા માટે Zoya Android APK ઇન્સ્ટોલ કરો.`
          );
        }
      }
      return true;
    }
    return false;
  };

  // Initialize LiveSession
  useEffect(() => {
    const session = new LiveSession({
      onStateChange: (newState) => {
        setState(newState);
        if (newState === 'disconnected') {
          setIsMuted(false);
        }
      },
      onError: (err) => {
        setErrorMessage(err);
      },
      onToolCall: (event) => {
        setActiveTool(event);
        // Handle in-app timer
        if (event.name === 'setTimerReminder' && event.args?.seconds) {
          setActiveTimer({
            seconds: event.args.seconds,
            title: event.args.title || 'Timer',
            remaining: event.args.seconds,
          });
        }
        // Handle voice-triggered phone calls
        if (event.name === 'makePhoneCall') {
          const targetStr = String(event.args?.target || '');
          let found = Boolean(event.args?.found && event.args?.phoneNumber);
          let resolvedName = String(event.args?.resolvedName || targetStr);
          let phoneNumber = String(event.args?.phoneNumber || '');

          if (!found && targetStr) {
            const localMatch = resolveLocalContactFallback(targetStr);
            if (localMatch && localMatch.phone) {
              found = true;
              resolvedName = localMatch.name;
              phoneNumber = localMatch.phone;
            }
          }

          const trigger: VoiceCallTrigger = {
            id: event.id,
            target: targetStr,
            resolvedName,
            phoneNumber,
            found,
          };
          setVoiceCallTrigger(trigger);
          setIsCallsOpen(true);
          if (found && phoneNumber) {
            triggerNativeDialer(phoneNumber);
          }
        }
        // Handle voice answer/reject of ringing incoming call
        if (event.name === 'handleIncomingCall') {
          const act = String(event.args?.action || '').toLowerCase();
          if (act === 'reject' || act === 'cut' || act === 'decline') {
            handleRejectIncomingCall();
          } else if (act === 'answer' || act === 'accept' || act === 'pickup') {
            handleAnswerIncomingCall();
          }
        }
        // Handle native Android controls (Flashlight, Wi-Fi, Mobile Data, Open App)
        executeNativeDeviceTool(event.name, event.args);
        // Auto-dismiss tool notification after 6 seconds
        setTimeout(() => {
          setActiveTool((curr) => (curr?.id === event.id ? null : curr));
        }, 6000);
      },
      onMoodChange: (newMood) => {
        setMood(newMood);
      },
      onEmotion: (newEmotion) => {
        setEmotion(newEmotion);
        setTimeout(() => setEmotion(null), 4000);
      },
      onUserVolume: (vol) => {
        setUserVolume(vol);
      },
      onAssistantVolume: (vol) => {
        setAssistantVolume(vol);
      },
    });

    sessionRef.current = session;

    return () => {
      session.disconnect();
    };
  }, []);

  // Timer countdown handler
  useEffect(() => {
    if (!activeTimer || activeTimer.remaining <= 0) return;

    const interval = setInterval(() => {
      setActiveTimer((prev) => {
        if (!prev) return null;
        if (prev.remaining <= 1) {
          // Play a small beep
          try {
            const AudioCtx =
              window.AudioContext || (window as any).webkitAudioContext;
            const ctx = new AudioCtx();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            gain.gain.setValueAtTime(0.3, ctx.currentTime);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start();
            osc.stop(ctx.currentTime + 0.3);
          } catch {}
          return null;
        }
        return { ...prev, remaining: prev.remaining - 1 };
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [activeTimer]);

  const handleToggleConnection = async () => {
    setErrorMessage(null);
    if (state === 'disconnected') {
      try {
        await sessionRef.current?.connect();
      } catch (err: any) {
        setErrorMessage(err.message || 'Failed to start session');
      }
    } else {
      sessionRef.current?.disconnect();
    }
  };

  const handleToggleMute = () => {
    if (sessionRef.current) {
      const nextMute = sessionRef.current.toggleMute();
      setIsMuted(nextMute);
    }
  };

  const handleSelectVoice = (voice: string) => {
    if (!isPro && voice !== 'Aoede') {
      openProUpgrade(`Pro Neural Voice: ${voice}`);
      return;
    }
    setSelectedVoice(voice);
    sessionRef.current?.setVoice(voice);
  };

  const handleMoodSelect = (newMood: ThemeMood) => {
    if (!isPro && newMood !== 'neon_rose') {
      openProUpgrade('Premium Aura Theme');
      return;
    }
    setMood(newMood);
  };

  const handlePromptClick = async (promptText: string) => {
    setActivePrompt(promptText);
    setTimeout(() => setActivePrompt(null), 2500);

    if (state === 'disconnected') {
      try {
        await sessionRef.current?.connect();
        // Send prompt as soon as connected
        const start = Date.now();
        const checkAndSend = setInterval(() => {
          if (sessionRef.current?.getState() === 'listening') {
            sessionRef.current.sendTextPrompt(promptText);
            clearInterval(checkAndSend);
          } else if (Date.now() - start > 6000) {
            clearInterval(checkAndSend);
          }
        }, 120);
      } catch (e: any) {
        setErrorMessage(e?.message || 'Failed to start session');
      }
    } else {
      sessionRef.current?.sendTextPrompt(promptText);
    }
  };

  const handleLogout = async () => {
    sessionRef.current?.disconnect();
    try {
      await logoutUser();
    } catch {}
    localStorage.removeItem('zoya_user');
    setCurrentUser(null);
  };

  // Public standalone Privacy, Terms, Cookies & Refund pages (accessible with or without login)
  if (currentPath === '/privacy-policy') {
    return (
      <PrivacyPolicyPage
        onBack={() => navigateTo('/')}
        onOpenTerms={() => navigateTo('/terms')}
        onOpenCookiesPolicy={() => navigateTo('/cookies')}
        onOpenRefundPolicy={() => navigateTo('/refund-policy')}
      />
    );
  }

  if (currentPath === '/terms') {
    return (
      <TermsPage
        onBack={() => navigateTo('/')}
        onOpenPrivacyPolicy={() => navigateTo('/privacy-policy')}
        onOpenCookiesPolicy={() => navigateTo('/cookies')}
        onOpenRefundPolicy={() => navigateTo('/refund-policy')}
      />
    );
  }

  if (currentPath === '/cookies') {
    return (
      <CookiesPolicyPage
        onBack={() => navigateTo('/')}
        onOpenPrivacyPolicy={() => navigateTo('/privacy-policy')}
        onOpenTerms={() => navigateTo('/terms')}
        onOpenRefundPolicy={() => navigateTo('/refund-policy')}
      />
    );
  }

  if (currentPath === '/refund-policy') {
    return (
      <RefundPolicyPage
        onBack={() => navigateTo('/')}
        onOpenPrivacyPolicy={() => navigateTo('/privacy-policy')}
        onOpenTerms={() => navigateTo('/terms')}
        onOpenCookiesPolicy={() => navigateTo('/cookies')}
      />
    );
  }

  // If verifying authentication state on initial load
  if (authLoading && !currentUser) {
    return (
      <div className="w-screen h-screen bg-[#070913] flex flex-col items-center justify-center text-white">
        <Loader2 className="w-8 h-8 text-purple-400 animate-spin mb-3" />
        <span className="text-xs font-mono text-white/50 tracking-wider">
          Loading Zoya...
        </span>
      </div>
    );
  }

  // If not logged in, show the exact Login & Signup Page matching the screenshot
  if (!currentUser) {
    return (
      <>
        <AuthPage
          onLoginSuccess={(user) => {
            setCurrentUser(user);
            localStorage.setItem('zoya_user', JSON.stringify(user));
            setActiveTab('home');
          }}
          onOpenPrivacyPolicy={() => navigateTo('/privacy-policy')}
          onOpenTerms={() => navigateTo('/terms')}
        />
        <StorageNoticeBanner onOpenCookiesPolicy={() => navigateTo('/cookies')} />
      </>
    );
  }

  // If App Lock is enabled and not yet unlocked in this session
  if (currentUser && isAppLocked) {
    return (
      <AppLockScreen
        onUnlock={() => setIsAppLocked(false)}
        onLogout={handleLogout}
      />
    );
  }

  // Render Settings View (Exact match to screenshot)
  if (activeTab === 'settings') {
    return (
      <>
        <ProfileView
          currentUser={currentUser}
          selectedVoice={selectedVoice}
          mood={mood}
          isPro={isPro}
          proStatus={proStatus}
          onOpenProUpgrade={openProUpgrade}
          onSelectVoice={handleSelectVoice}
          onSelectMood={handleMoodSelect}
          onNavigateHome={() => setActiveTab('home')}
          onNavigateChat={() => setActiveTab('chat')}
          onNavigateExplore={() => setActiveTab('explore')}
          onLogout={handleLogout}
          onAccountDeleted={() => {
            sessionRef.current?.disconnect();
            setCurrentUser(null);
            setActiveTab('home');
          }}
          onTriggerAppLock={() => {
            sessionStorage.removeItem('zoya_app_unlocked');
            setIsAppLocked(true);
          }}
          onOpenPrivacyPolicy={() => navigateTo('/privacy-policy')}
          onOpenTerms={() => navigateTo('/terms')}
          onOpenCookiesPolicy={() => navigateTo('/cookies')}
          onOpenRefundPolicy={() => navigateTo('/refund-policy')}
        />
        <ProUpgradeModal
          isOpen={isProModalOpen}
          currentUser={currentUser}
          lockedFeatureLabel={lockedFeatureLabel}
          onClose={() => setIsProModalOpen(false)}
          onProStatusUpdated={(status) => {
            setProStatus(status);
            setCurrentUser((prev) =>
              prev ? { ...prev, isPro: status.isPro, plan: status.plan } : prev
            );
          }}
        />
        <StorageNoticeBanner
          elevated
          onOpenCookiesPolicy={() => navigateTo('/cookies')}
        />
      </>
    );
  }

  // Render Chat View
  if (activeTab === 'chat') {
    return (
      <ChatView
        currentUser={currentUser}
        onSendTextPrompt={handlePromptClick}
        onNavigateHome={() => setActiveTab('home')}
        onNavigateExplore={() => setActiveTab('explore')}
        onNavigateSettings={() => setActiveTab('settings')}
      />
    );
  }

  // Render Explore View
  if (activeTab === 'explore') {
    return (
      <>
        <ExploreView
          isPro={isPro}
          onOpenProUpgrade={openProUpgrade}
          onTriggerTool={(name, args) => {
            setActiveTool({ id: Date.now().toString(), name, args, timestamp: Date.now() });
            if (name === 'openCalls') {
              setIsCallsOpen(true);
            }
            executeNativeDeviceTool(name, args);
            if (name === 'changeThemeMood') handleMoodSelect(args.mood);
            if (name === 'setTimerReminder') {
              setActiveTimer({ seconds: args.seconds, title: args.title, remaining: args.seconds });
            }
            if (name === 'openWebsite' && args.url) {
              try {
                window.open(args.url, '_blank', 'noopener,noreferrer');
              } catch {}
            }
            if (name === 'searchWeb' && args.query) {
              try {
                window.open(
                  `https://www.google.com/search?q=${encodeURIComponent(args.query)}`,
                  '_blank',
                  'noopener,noreferrer'
                );
              } catch {}
            }
          }}
          onSelectMood={handleMoodSelect}
          onNavigateHome={() => setActiveTab('home')}
          onNavigateChat={() => setActiveTab('chat')}
          onNavigateSettings={() => setActiveTab('settings')}
        />
        <CallsModal
          isOpen={isCallsOpen}
          onClose={() => setIsCallsOpen(false)}
          sessionState={state}
          isMuted={isMuted}
          onToggleZoyaCall={handleToggleConnection}
          onToggleMute={handleToggleMute}
          voiceCallTrigger={voiceCallTrigger}
          onClearVoiceCallTrigger={() => setVoiceCallTrigger(null)}
          onSimulateIncomingCall={handleTriggerIncomingCall}
        />
        <IncomingCallOverlay
          incomingCall={incomingCall}
          callPhase={incomingCallPhase}
          sessionState={state}
          isMuted={isMuted}
          onAnswer={handleAnswerIncomingCall}
          onReject={handleRejectIncomingCall}
          onEndActiveCall={handleEndIncomingActiveCall}
          onToggleMute={handleToggleMute}
          onAskZoyaAnnounce={handleAskZoyaAnnounceIncoming}
        />
        <ProUpgradeModal
          isOpen={isProModalOpen}
          currentUser={currentUser}
          lockedFeatureLabel={lockedFeatureLabel}
          onClose={() => setIsProModalOpen(false)}
          onProStatusUpdated={(status) => {
            setProStatus(status);
            setCurrentUser((prev) =>
              prev ? { ...prev, isPro: status.isPro, plan: status.plan } : prev
            );
          }}
        />
        {deviceNotice && (
          <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 w-11/12 max-w-md px-4 py-2.5 rounded-2xl bg-[#0e1738]/95 border border-cyan-400/45 text-xs text-cyan-100 shadow-2xl backdrop-blur-md text-center">
            {deviceNotice}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#07050d] text-white flex flex-col justify-between font-sans select-none">
      {/* Dynamic Aura Background Lighting */}
      <div
        className="absolute inset-0 pointer-events-none transition-colors duration-1000"
        style={{
          background:
            mood === 'neon_rose'
              ? 'radial-gradient(ellipse at 50% 45%, rgba(255, 20, 147, 0.16) 0%, rgba(147, 51, 234, 0.08) 50%, #07050d 100%)'
              : mood === 'cyber_cyan'
              ? 'radial-gradient(ellipse at 50% 45%, rgba(0, 242, 254, 0.16) 0%, rgba(59, 130, 246, 0.08) 50%, #07050d 100%)'
              : mood === 'electric_violet'
              ? 'radial-gradient(ellipse at 50% 45%, rgba(192, 132, 252, 0.18) 0%, rgba(124, 58, 237, 0.09) 50%, #07050d 100%)'
              : mood === 'emerald_matrix'
              ? 'radial-gradient(ellipse at 50% 45%, rgba(0, 255, 135, 0.14) 0%, rgba(5, 150, 105, 0.08) 50%, #07050d 100%)'
              : 'radial-gradient(ellipse at 50% 45%, rgba(251, 191, 36, 0.15) 0%, rgba(249, 115, 22, 0.08) 50%, #07050d 100%)',
        }}
      />

      {/* Cyberpunk Grid Mesh Overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-20"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255, 255, 255, 0.12) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Top Section: Futuristic HUD */}
      <div className="relative z-20 w-full flex flex-col items-center">
        <StatusHud
          state={state}
          mood={mood}
          isMuted={isMuted}
          selectedVoice={selectedVoice}
          activeTool={activeTool}
          currentUser={currentUser}
          isPro={isPro}
          onOpenProUpgrade={openProUpgrade}
          onLogout={handleLogout}
          onToggleMute={handleToggleMute}
          onOpenSettings={() => setActiveTab('settings')}
          onSelectMood={handleMoodSelect}
        />
      </div>

      {/* Active Timer Pill Floating Widget */}
      {activeTimer && (
        <div className="absolute top-20 right-4 z-30 px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/40 backdrop-blur-md flex items-center space-x-2 shadow-lg animate-pulse">
          <Clock className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-xs font-mono font-bold text-amber-300">
            {Math.floor(activeTimer.remaining / 60)}:
            {(activeTimer.remaining % 60).toString().padStart(2, '0')}
          </span>
          <span className="text-[10px] text-white/70 truncate max-w-[80px]">
            {activeTimer.title}
          </span>
        </div>
      )}

      {/* Android Native Bridge Notice Banner */}
      {deviceNotice && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-40 w-11/12 max-w-md px-4 py-2.5 rounded-2xl bg-[#0e1738]/95 border border-cyan-400/45 backdrop-blur-md shadow-2xl text-center">
          <p className="text-xs text-cyan-100">{deviceNotice}</p>
        </div>
      )}

      {/* Error Alert Banner */}
      {errorMessage && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 z-40 w-11/12 max-w-md px-4 py-3 rounded-2xl bg-rose-950/80 border border-rose-500/50 backdrop-blur-md shadow-2xl flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            <p className="text-xs text-rose-200">{errorMessage}</p>
          </div>
          <button
            onClick={handleToggleConnection}
            className="px-2.5 py-1 rounded-lg bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 text-xs font-medium flex items-center space-x-1 cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Retry</span>
          </button>
        </div>
      )}

      {/* Center Section: Hologram Orb & Personality */}
      <main className="relative z-10 flex-1 flex flex-col items-center justify-center px-4">
        <HologramOrb
          state={state}
          mood={mood}
          userVolume={userVolume}
          assistantVolume={assistantVolume}
          emotion={emotion}
          onOrbClick={handleToggleConnection}
        />

        {/* Live Speaking / Listening Subtitle Hint */}
        <div className="mt-4 text-center max-w-sm">
          {state === 'speaking' && (
            <p className="text-sm font-medium tracking-wide text-pink-300 animate-pulse">
              “Bolo bolo, himmat hai toh beech mein rok ke dikhao...”
            </p>
          )}
          {state === 'listening' && (
            <p className="text-sm text-white/80 tracking-wide font-mono">
              Bindaas bolo — Zoya Hindi mein sun rahi hai...
            </p>
          )}
          {state === 'connecting' && (
            <p className="text-xs text-white/50 tracking-wider font-mono">
              Zoya se connection jud raha hai...
            </p>
          )}
          {state === 'disconnected' && (
            <p className="text-xs text-white/60 tracking-wider">
              Zoya ko jagane ke liye button ya orb dabayein
            </p>
          )}
        </div>
      </main>

      {/* Bottom Section: Controls & Conversation Starters */}
      <footer className="relative z-20 w-full flex flex-col items-center pb-6 px-4">
        {/* Quick Voice Prompt Suggestions */}
        <div className="w-full max-w-lg mb-4">
          <div className="flex items-center justify-between px-2 mb-1.5">
            <span className="text-[10px] uppercase font-mono tracking-wider text-white/60 flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-pink-400" /> Zoya Se Hindi Mein
              Pucho:
            </span>
          </div>
          <div className="flex items-center space-x-2 overflow-x-auto no-scrollbar py-1">
            {SUGGESTED_PROMPTS.map((prompt, idx) => (
              <button
                key={idx}
                onClick={() => handlePromptClick(prompt)}
                className={`shrink-0 px-3 py-1.5 rounded-full border text-xs transition-all backdrop-blur-sm cursor-pointer ${
                  activePrompt === prompt
                    ? 'bg-pink-500/25 border-pink-400 text-white scale-105 shadow-[0_0_15px_rgba(236,72,153,0.4)]'
                    : 'bg-white/5 border-white/10 hover:border-pink-500/40 hover:bg-pink-500/10 text-white/70 hover:text-white active:scale-95'
                }`}
              >
                “{prompt}”
              </button>
            ))}
          </div>
        </div>

        {/* Central Tactical Trigger Bar */}
        <div className="flex items-center space-x-3">
          {/* Quick Calls & Dialer Button (Free for All Users) */}
          <button
            type="button"
            onClick={() => setIsCallsOpen(true)}
            className="min-h-[48px] px-4 py-3 rounded-full border border-emerald-500/45 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 hover:text-emerald-200 transition-all cursor-pointer flex items-center justify-center gap-1.5 text-xs font-bold shadow-lg shadow-emerald-500/10 whitespace-nowrap shrink-0"
            title="Calls & Speed Dial (Free)"
            aria-label="Open Calls & Dialer"
          >
            <Phone className="w-4 h-4" />
            <span>Call</span>
          </button>

          {/* Mute Button (When Connected) */}
          {state !== 'disconnected' && (
            <button
              onClick={handleToggleMute}
              className={`min-h-[48px] min-w-[48px] p-3 rounded-full border transition-all cursor-pointer flex items-center justify-center ${
                isMuted
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-400 shadow-lg shadow-rose-500/20'
                  : 'bg-white/5 border-white/15 text-white/70 hover:text-white'
              }`}
              title={isMuted ? 'Mic Unmute Karein' : 'Mic Mute Karein'}
            >
              {isMuted ? (
                <MicOff className="w-5 h-5" />
              ) : (
                <Mic className="w-5 h-5 text-emerald-400" />
              )}
            </button>
          )}

          {/* Main Power / Wake Button */}
          <button
            onClick={handleToggleConnection}
            className={`relative min-h-[48px] flex items-center justify-center px-7 py-3 rounded-full font-bold text-sm tracking-wider uppercase transition-all duration-300 shadow-2xl cursor-pointer ${
              state === 'disconnected'
                ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-purple-600 text-white shadow-pink-500/30 hover:scale-105 active:scale-95'
                : state === 'connecting'
                ? 'bg-amber-500/20 border border-amber-500/50 text-amber-300'
                : 'bg-rose-500/20 border border-rose-500/50 text-rose-300 hover:bg-rose-500/30'
            }`}
          >
            {state === 'disconnected' && (
              <span className="flex items-center space-x-2">
                <Power className="w-4 h-4" />
                <span>Zoya Se Baat Karo</span>
              </span>
            )}
            {state === 'connecting' && (
              <span className="flex items-center space-x-2">
                <div className="w-4 h-4 border-2 border-amber-300/30 border-t-amber-300 rounded-full animate-spin" />
                <span>Connecting...</span>
              </span>
            )}
            {(state === 'listening' || state === 'speaking') && (
              <span className="flex items-center space-x-2">
                <Power className="w-4 h-4 text-rose-400" />
                <span>Disconnect Karein</span>
              </span>
            )}
          </button>
        </div>

        {/* Footer Credit & Latency Badge */}
        <div className="mt-2 mb-1 flex items-center space-x-3 text-[10px] text-white/60 font-mono tracking-widest uppercase">
          <span className="text-emerald-400/90 font-bold flex items-center gap-1">
            <Zap className="w-3 h-3 text-emerald-400" /> Fast Response
          </span>
          <span>•</span>
          <span>Gemini 3.8 Live</span>
          <span>•</span>
          <span>Low Latency Audio</span>
        </div>
      </footer>

      {/* Persistent Bottom Nav Bar on Home View */}
      <nav className="relative z-30 w-full max-w-md mx-auto bg-[#070919]/95 backdrop-blur-xl border-t border-[#182146] py-2 px-6 flex items-center justify-around shrink-0">
        <button
          onClick={() => setActiveTab('home')}
          className="flex flex-col items-center space-y-1 text-[#8b5cf6] cursor-pointer"
        >
          <HomeIcon className="w-5 h-5 drop-shadow-[0_0_8px_rgba(139,92,246,0.6)]" />
          <span className="text-[11px] font-bold tracking-tight text-[#8b5cf6]">Home</span>
        </button>

        <button
          onClick={() => setActiveTab('chat')}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white transition-colors cursor-pointer"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Chat</span>
        </button>

        <button
          onClick={() => setActiveTab('explore')}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white transition-colors cursor-pointer"
        >
          <Compass className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Explore</span>
        </button>

        <button
          onClick={() => setActiveTab('settings')}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white transition-colors cursor-pointer"
        >
          <SettingsIcon className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Settings</span>
        </button>
      </nav>

      {/* Settings Modal */}
      <SettingsDrawer
        isOpen={isSettingsOpen}
        selectedVoice={selectedVoice}
        isPro={isPro}
        onSelectVoice={handleSelectVoice}
        onOpenProUpgrade={openProUpgrade}
        onClose={() => setIsSettingsOpen(false)}
      />

      {/* ₹499 Lifetime Pro UPI Checkout Modal */}
      <ProUpgradeModal
        isOpen={isProModalOpen}
        currentUser={currentUser}
        lockedFeatureLabel={lockedFeatureLabel}
        onClose={() => setIsProModalOpen(false)}
        onProStatusUpdated={(status) => {
          setProStatus(status);
          setCurrentUser((prev) =>
            prev ? { ...prev, isPro: status.isPro, plan: status.plan } : prev
          );
        }}
      />

      {/* Calls & Speed Dial Modal */}
      <CallsModal
        isOpen={isCallsOpen}
        onClose={() => setIsCallsOpen(false)}
        sessionState={state}
        isMuted={isMuted}
        onToggleZoyaCall={handleToggleConnection}
        onToggleMute={handleToggleMute}
        voiceCallTrigger={voiceCallTrigger}
        onClearVoiceCallTrigger={() => setVoiceCallTrigger(null)}
        onSimulateIncomingCall={handleTriggerIncomingCall}
      />

      {/* Incoming Call Ring & Voice Answer/Reject Overlay */}
      <IncomingCallOverlay
        incomingCall={incomingCall}
        callPhase={incomingCallPhase}
        sessionState={state}
        isMuted={isMuted}
        onAnswer={handleAnswerIncomingCall}
        onReject={handleRejectIncomingCall}
        onEndActiveCall={handleEndIncomingActiveCall}
        onToggleMute={handleToggleMute}
        onAskZoyaAnnounce={handleAskZoyaAnnounceIncoming}
      />

      {/* Non-blocking Essential Storage Notice */}
      <StorageNoticeBanner
        elevated
        onOpenCookiesPolicy={() => navigateTo('/cookies')}
      />
    </div>
  );
}
