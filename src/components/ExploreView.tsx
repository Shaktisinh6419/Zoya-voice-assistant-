import React from 'react';
import {
  ChevronLeft,
  Youtube,
  Music,
  Search,
  Palette,
  Clock,
  Sparkles,
  Flame,
  Home,
  MessageCircle,
  Compass,
  Settings as SettingsIcon,
  Wifi,
  Battery,
  ExternalLink,
  Lock,
  Crown,
  PhoneCall,
  Flashlight,
  Globe,
  Smartphone,
  Download,
  Camera,
} from 'lucide-react';
import { ThemeMood } from '../services/liveSession';
import { isNativeAndroidApk } from '../services/androidBridge';

interface ExploreViewProps {
  isPro?: boolean;
  onOpenProUpgrade?: (featureLabel?: string) => void;
  onTriggerTool: (toolName: string, args: any) => void;
  onSelectMood: (mood: ThemeMood) => void;
  onNavigateHome: () => void;
  onNavigateChat: () => void;
  onNavigateSettings: () => void;
}

const CAPABILITIES = [
  {
    id: 'calls',
    title: 'Phone Calls & Zoya Dialer (Free)',
    desc: 'બધા ફ્રી યુઝર્સ માટે — Number dial, contacts aur Zoya voice call',
    icon: PhoneCall,
    color: '#10b981',
    actionText: 'Open Calls',
    action: (trigger: any) => trigger('openCalls', {}),
  },
  {
    id: 'flashlight',
    title: 'Flashlight On / Off (APK Native)',
    desc: 'બોલો "Flashlight on kar" અથવા અહીં ટચ કરીને ટોર્ચ ચાલુ/બંધ કરો',
    icon: Flashlight,
    color: '#facc15',
    actionText: 'Toggle Torch',
    action: (trigger: any) => trigger('controlFlashlight', { mode: 'toggle' }),
  },
  {
    id: 'wifi',
    title: 'Wi-Fi Control (APK Native)',
    desc: 'બોલો "Wi-Fi on/off kar" — Android Wi-Fi કંટ્રોલ પેનલ ખોલો',
    icon: Wifi,
    color: '#06b6d4',
    actionText: 'Wi-Fi Panel',
    action: (trigger: any) => trigger('controlWifi', { mode: 'settings' }),
  },
  {
    id: 'internet',
    title: 'Mobile Internet / Data (APK Native)',
    desc: 'બોલો "Internet on/off kar" — Mobile Data Quick Panel ખોલો',
    icon: Globe,
    color: '#3b82f6',
    actionText: 'Data Panel',
    action: (trigger: any) => trigger('controlMobileInternet', { mode: 'settings' }),
  },
  {
    id: 'whatsapp_app',
    title: 'Open WhatsApp / Native Apps',
    desc: 'બોલો "WhatsApp khol", "Instagram khol", "Camera khol" — ફોનની એપ્સ ખોલો',
    icon: Smartphone,
    color: '#22c55e',
    actionText: 'Open WhatsApp',
    action: (trigger: any) => trigger('openAndroidApp', { appName: 'WhatsApp' }),
  },
  {
    id: 'camera_app',
    title: 'Open Phone Camera (APK Native)',
    desc: 'ફોનનો નેટિવ કેમેરા સીધો વૉઇસ કે ટચથી ખોલો',
    icon: Camera,
    color: '#a855f7',
    actionText: 'Open Camera',
    action: (trigger: any) => trigger('openAndroidApp', { appName: 'Camera' }),
  },
  {
    id: 'youtube',
    title: 'YouTube Assistant',
    desc: 'Zoya ko YouTube kholne aur trending songs chalane ko kahein',
    icon: Youtube,
    color: '#ef4444',
    actionText: 'YouTube Kholo',
    action: (trigger: any) => trigger('openWebsite', { url: 'https://youtube.com', label: 'YouTube' }),
  },
  {
    id: 'spotify',
    title: 'Spotify Chill Beats',
    desc: 'Lofi, Bollywood romance aur party tracks instantly play karein',
    icon: Music,
    color: '#10b981',
    actionText: 'Spotify Kholo',
    action: (trigger: any) => trigger('openWebsite', { url: 'https://open.spotify.com', label: 'Spotify' }),
  },
  {
    id: 'search',
    title: 'Live Google Search',
    desc: 'Trending news, cricket scores aur Bollywood updates dhoondo',
    icon: Search,
    color: '#3b82f6',
    actionText: 'Trending News Search',
    action: (trigger: any) => trigger('searchWeb', { query: 'India trending news today' }),
  },
  {
    id: 'timer',
    title: 'Quick Focus Timer',
    desc: '5 minute coffee ya workout timer turant activate karein',
    icon: Clock,
    color: '#f59e0b',
    actionText: '5-Min Timer Lagao',
    action: (trigger: any) => trigger('setTimerReminder', { seconds: 300, title: 'Focus Sprint' }),
  },
  {
    id: 'roast',
    title: 'Sassy Roast & Flirt',
    desc: 'Zoya ka trademark witty roast ya cute compliments suniye',
    icon: Flame,
    color: '#ec4899',
    isProFeature: true,
    actionText: 'Roast Sunao',
    action: (trigger: any) => trigger('expressEmotion', { emotion: 'tease' }),
  },
];

export const ExploreView: React.FC<ExploreViewProps> = ({
  isPro = false,
  onOpenProUpgrade,
  onTriggerTool,
  onSelectMood,
  onNavigateHome,
  onNavigateChat,
  onNavigateSettings,
}) => {
  return (
    <div className="fixed inset-0 w-full h-full bg-[#070919] text-white flex flex-col font-sans select-none overflow-y-auto overscroll-contain">
      <div className="w-full max-w-md mx-auto px-5 pt-3">
        {/* Status Bar */}
        <div className="w-full flex items-center justify-between text-xs text-white/90 font-medium pt-1 pb-3 px-1">
          <span className="font-semibold tracking-tight text-[13px]">9:41</span>
          <div className="flex items-center space-x-2 text-white/80">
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

        {/* Header */}
        <div className="w-full flex items-center justify-between py-2 border-b border-[#182146] mb-4">
          <button
            onClick={onNavigateHome}
            className="p-2 -ml-2 rounded-full text-white/80 hover:text-white"
          >
            <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
          </button>
          <h1 className="text-base font-bold text-white tracking-wide">Explore Zoya</h1>
          <div className="w-6" />
        </div>

        {/* Pro Membership Banner */}
        {onOpenProUpgrade && (
          <button
            type="button"
            onClick={() => onOpenProUpgrade()}
            className={`w-full mb-4 rounded-2xl p-4 border text-left flex items-center justify-between transition-all cursor-pointer ${
              isPro
                ? 'bg-emerald-500/10 border-emerald-400/35'
                : 'bg-gradient-to-r from-amber-500/15 to-orange-500/10 border-amber-400/40 hover:border-amber-300'
            }`}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
                {isPro ? <Crown className="w-5 h-5 text-emerald-300" /> : <Lock className="w-5 h-5" />}
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  {isPro ? 'Lifetime Pro Active' : 'Unlock Zoya Lifetime Pro — ₹499'}
                </h3>
                <p className="text-xs text-white/65">
                  {isPro
                    ? 'બધા Pro અવાજ, થીમ અને સ્પેશિયલ ફીચર્સ અનલૉક છે'
                    : 'Pay ₹499 UPI · UTR નાખી Admin Approval થી અનલૉક કરો'}
                </p>
              </div>
            </div>
            <span className={`text-xs font-bold shrink-0 ${isPro ? 'text-emerald-300' : 'text-amber-300'}`}>
              {isPro ? 'Active ✓' : 'Unlock'}
            </span>
          </button>
        )}

        {/* Android APK Status & Project Export Banner */}
        <div className="w-full mb-4 rounded-2xl p-4 border border-cyan-500/35 bg-[#0c1634] space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/35 flex items-center justify-center text-cyan-300 shrink-0">
                <Smartphone className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  {isNativeAndroidApk()
                    ? 'Zoya Android APK Active ✓'
                    : 'Zoya Native Android APK Project'}
                </h3>
                <p className="text-[11px] text-white/65 leading-snug mt-0.5">
                  {isNativeAndroidApk()
                    ? 'Flashlight, Apps, Phonebook Contacts અને Hands-Free Calling આ APK માં સક્રિય છે.'
                    : 'Flashlight, Wi-Fi/Data Panel, Installed Apps અને Hands-Free SIM Calling માટે Android Project (.zip) ડાઉનલોડ કરીને APK બિલ્ડ કરો.'}
                </p>
              </div>
            </div>
          </div>
          {!isNativeAndroidApk() && (
            <a
              href="/api/android/download-zip"
              download="zoya-android-apk-project.zip"
              className="w-full min-h-[42px] px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>Download Android APK Project (.zip)</span>
            </a>
          )}
        </div>

        {/* Feature Cards Grid */}
        <div className="space-y-3">
          {CAPABILITIES.map((cap: any) => {
            const Icon = cap.icon;
            const locked = Boolean(cap.isProFeature && !isPro);
            return (
              <div
                key={cap.id}
                onClick={() =>
                  locked && onOpenProUpgrade
                    ? onOpenProUpgrade(cap.title)
                    : cap.action(onTriggerTool)
                }
                className={`w-full rounded-2xl bg-[#0f142e] border p-4 flex items-center justify-between transition-all cursor-pointer shadow-lg active:scale-[0.99] group ${
                  locked
                    ? 'border-amber-400/30 hover:border-amber-400/60'
                    : 'border-[#1e2752] hover:border-purple-500/40'
                }`}
              >
                <div className="flex items-center space-x-3.5">
                  <div
                    className="w-11 h-11 rounded-2xl flex items-center justify-center border shadow-md"
                    style={{
                      backgroundColor: `${cap.color}15`,
                      borderColor: `${cap.color}40`,
                      color: cap.color,
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white group-hover:text-purple-300 transition-colors flex items-center gap-1.5">
                      <span>{cap.title}</span>
                      {locked && <Lock className="w-3.5 h-3.5 text-amber-300" />}
                    </h3>
                    <p className="text-xs text-[#7f8fae] max-w-[210px] leading-tight mt-0.5">
                      {cap.desc}
                    </p>
                  </div>
                </div>
                <div className={`flex items-center space-x-1.5 text-xs font-semibold ${locked ? 'text-amber-300' : 'text-purple-400'}`}>
                  <span className="hidden sm:inline">{locked ? 'Pro ₹499' : cap.actionText}</span>
                  {locked ? <Lock className="w-4 h-4" /> : <ExternalLink className="w-4 h-4" />}
                </div>
              </div>
            );
          })}
        </div>
        <div className="h-28 w-full shrink-0" />
      </div>

      {/* Bottom Nav Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-[#070919]/95 backdrop-blur-xl border-t border-[#182146] py-2 px-6 flex items-center justify-around max-w-md mx-auto">
        <button
          onClick={onNavigateHome}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white cursor-pointer"
        >
          <Home className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Home</span>
        </button>

        <button
          onClick={onNavigateChat}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white cursor-pointer"
        >
          <MessageCircle className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Chat</span>
        </button>

        <button className="flex flex-col items-center space-y-1 text-[#8b5cf6] cursor-pointer">
          <Compass className="w-5 h-5 drop-shadow-[0_0_8px_rgba(139,92,246,0.6)]" />
          <span className="text-[11px] font-bold tracking-tight text-[#8b5cf6]">Explore</span>
        </button>

        <button
          onClick={onNavigateSettings}
          className="flex flex-col items-center space-y-1 text-white/50 hover:text-white cursor-pointer"
        >
          <SettingsIcon className="w-5 h-5" />
          <span className="text-[11px] font-medium tracking-tight">Settings</span>
        </button>
      </nav>
    </div>
  );
};
