import React from 'react';
import { SessionState, ThemeMood, ToolCallEvent } from '../services/liveSession';
import {
  Sparkles,
  Volume2,
  VolumeX,
  Radio,
  ExternalLink,
  Flame,
  Settings,
  Clock,
  Lock,
  Crown,
  Phone,
  Flashlight,
  Wifi,
  Globe,
  Smartphone,
} from 'lucide-react';

interface StatusHudProps {
  state: SessionState;
  mood: ThemeMood;
  isMuted: boolean;
  selectedVoice: string;
  activeTool: ToolCallEvent | null;
  currentUser?: { name: string; email: string } | null;
  isPro?: boolean;
  onOpenProUpgrade?: (featureLabel?: string) => void;
  onLogout?: () => void;
  onToggleMute: () => void;
  onOpenSettings: () => void;
  onSelectMood: (mood: ThemeMood) => void;
}

const MOODS: { id: ThemeMood; name: string; color: string }[] = [
  { id: 'neon_rose', name: 'Neon Rose', color: '#ff1493' },
  { id: 'cyber_cyan', name: 'Cyber Cyan', color: '#00f2fe' },
  { id: 'electric_violet', name: 'Ultraviolet', color: '#c084fc' },
  { id: 'emerald_matrix', name: 'Matrix', color: '#00ff87' },
  { id: 'solar_gold', name: 'Solar Gold', color: '#fbbf24' },
];

export const StatusHud: React.FC<StatusHudProps> = ({
  state,
  mood,
  isMuted,
  selectedVoice,
  activeTool,
  currentUser,
  isPro = false,
  onOpenProUpgrade,
  onLogout,
  onToggleMute,
  onOpenSettings,
  onSelectMood,
}) => {
  return (
    <div className="w-full flex flex-col items-center pointer-events-auto">
      {/* Top Header Bar */}
      <header className="w-full max-w-xl px-4 py-3 flex items-center justify-between border-b border-white/10 bg-black/40 backdrop-blur-md rounded-b-2xl">
        {/* Brand & Persona */}
        <div className="flex items-center space-x-2.5">
          <div className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-white/5 border border-white/15">
            <Radio className="w-4 h-4 text-pink-400" />
            {state !== 'disconnected' && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full animate-ping" />
            )}
            {state !== 'disconnected' && (
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-emerald-400 rounded-full" />
            )}
          </div>
          <div>
            <div className="flex items-center space-x-1.5">
              <span className="text-sm font-black tracking-widest text-white uppercase">
                Zoya
              </span>
              <span className="text-[10px] px-1.5 py-0.2 font-mono text-pink-400 border border-pink-500/40 rounded-sm bg-pink-500/10">
                LIVE
              </span>
              <span className="text-[10px] px-1.5 py-0.2 font-mono text-emerald-400 border border-emerald-500/40 rounded-sm bg-emerald-500/10">
                HINDI
              </span>
            </div>
            <p className="text-[10px] text-white/60 tracking-wider font-mono flex items-center gap-1">
              <Flame className="w-2.5 h-2.5 text-pink-400" /> Sassy, Witty & Hindi
            </p>
          </div>
        </div>

        {/* User profile & Audio Specs & Controls */}
        <div className="flex items-center space-x-2">
          {onOpenProUpgrade && (
            <button
              type="button"
              onClick={() => onOpenProUpgrade()}
              className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-bold flex items-center gap-1 transition-all cursor-pointer ${
                isPro
                  ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-300'
                  : 'bg-amber-400/15 border-amber-400/40 text-amber-300 hover:bg-amber-400/25'
              }`}
              title={isPro ? 'Lifetime Pro Active' : 'Unlock Lifetime Pro ₹499'}
            >
              {isPro ? <Crown className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
              <span>{isPro ? 'PRO' : '₹499 Pro'}</span>
            </button>
          )}

          {currentUser && (
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-xl bg-white/5 border border-white/10">
              <div className="w-5 h-5 rounded-full bg-gradient-to-tr from-purple-500 to-pink-500 flex items-center justify-center text-[10px] font-bold text-white uppercase">
                {currentUser.name.charAt(0)}
              </div>
              <span className="text-xs text-white/80 font-medium max-w-[70px] truncate">
                {currentUser.name}
              </span>
              {onLogout && (
                <button
                  onClick={onLogout}
                  className="text-[10px] text-white/40 hover:text-rose-400 ml-1 transition-colors"
                  title="Logout"
                >
                  Exit
                </button>
              )}
            </div>
          )}

          {/* Mute Button */}
          {state !== 'disconnected' && (
            <button
              onClick={onToggleMute}
              className={`p-2 rounded-xl border transition-all text-xs font-mono flex items-center ${
                isMuted
                  ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                  : 'bg-white/5 border-white/15 text-white/80 hover:text-white hover:bg-white/10'
              }`}
              title={isMuted ? 'Unmute microphone' : 'Mute microphone'}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-rose-400" />
              ) : (
                <Volume2 className="w-4 h-4 text-emerald-400" />
              )}
            </button>
          )}

          {/* Quick Settings Drawer trigger */}
          <button
            onClick={onOpenSettings}
            className="p-2 rounded-xl bg-white/5 border border-white/15 text-white/70 hover:text-white hover:bg-white/10 transition-all"
            title="Session Settings"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Real-time Tool Action Banner */}
      {activeTool && (
        <div className="mt-3 w-full max-w-sm px-3.5 py-2 rounded-xl bg-purple-950/70 border border-purple-500/40 shadow-xl backdrop-blur-md flex items-center justify-between animate-in fade-in slide-in-from-top-2 duration-300">
          <div className="flex items-center space-x-2 text-xs">
            {activeTool.name === 'openWebsite' && (
              <ExternalLink className="w-3.5 h-3.5 text-pink-400" />
            )}
            {activeTool.name === 'searchWeb' && (
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            )}
            {activeTool.name === 'setTimerReminder' && (
              <Clock className="w-3.5 h-3.5 text-amber-400" />
            )}
            {activeTool.name === 'changeThemeMood' && (
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
            )}
            {activeTool.name === 'makePhoneCall' && (
              <Phone className="w-3.5 h-3.5 text-emerald-400" />
            )}
            {activeTool.name === 'controlFlashlight' && (
              <Flashlight className="w-3.5 h-3.5 text-amber-300" />
            )}
            {activeTool.name === 'controlWifi' && (
              <Wifi className="w-3.5 h-3.5 text-cyan-400" />
            )}
            {activeTool.name === 'controlMobileInternet' && (
              <Globe className="w-3.5 h-3.5 text-blue-400" />
            )}
            {activeTool.name === 'openAndroidApp' && (
              <Smartphone className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span className="text-white/90 font-medium">
              {activeTool.name === 'openWebsite' &&
                `Action: ${activeTool.args?.label || activeTool.args?.url || 'Opening website'}`}
              {activeTool.name === 'searchWeb' &&
                `Searching: "${activeTool.args?.query}"`}
              {activeTool.name === 'changeThemeMood' &&
                `Aura Mood: ${activeTool.args?.mood}`}
              {activeTool.name === 'setTimerReminder' &&
                `Timer: ${activeTool.args?.seconds}s (${activeTool.args?.title})`}
              {activeTool.name === 'expressEmotion' &&
                `Feeling: ${activeTool.args?.emotion}`}
              {activeTool.name === 'makePhoneCall' &&
                (activeTool.args?.found
                  ? `Calling: ${activeTool.args?.resolvedName} (${activeTool.args?.phoneNumber})`
                  : `Call target: ${activeTool.args?.target || 'Number needed'}`)}
              {activeTool.name === 'handleIncomingCall' &&
                (activeTool.args?.action === 'reject'
                  ? 'Incoming Call Rejected'
                  : 'Incoming Call Answered')}
              {activeTool.name === 'controlFlashlight' &&
                `Flashlight: ${String(activeTool.args?.mode || 'toggle').toUpperCase()}`}
              {activeTool.name === 'controlWifi' &&
                `Wi-Fi: ${String(activeTool.args?.mode || 'settings').toUpperCase()}`}
              {activeTool.name === 'controlMobileInternet' &&
                `Mobile Internet: ${String(activeTool.args?.mode || 'settings').toUpperCase()}`}
              {activeTool.name === 'openAndroidApp' &&
                `App Launch: ${activeTool.args?.appName || 'Android App'}`}
            </span>
          </div>
          <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-pink-500/20 text-pink-300 border border-pink-500/30">
            Executed
          </span>
        </div>
      )}

      {/* Aura Mood Pill Selector */}
      <div className="mt-2.5 flex items-center space-x-2 px-3 py-1 rounded-full bg-black/30 border border-white/10 backdrop-blur-sm">
        <span className="text-[10px] uppercase tracking-wider text-white/40 font-mono mr-1">
          Aura:
        </span>
        {MOODS.map((m) => {
          const isLocked = !isPro && m.id !== 'neon_rose';
          return (
            <button
              key={m.id}
              onClick={() =>
                isLocked && onOpenProUpgrade
                  ? onOpenProUpgrade(`Aura Theme: ${m.name}`)
                  : onSelectMood(m.id)
              }
              className={`relative w-4 h-4 rounded-full transition-all flex items-center justify-center cursor-pointer ${
                mood === m.id
                  ? 'scale-125 ring-2 ring-white shadow-md'
                  : isLocked
                  ? 'opacity-45 hover:opacity-90'
                  : 'opacity-60 hover:opacity-100 hover:scale-110'
              }`}
              style={{ backgroundColor: m.color }}
              title={isLocked ? `${m.name} (Pro 🔒 ₹499)` : m.name}
            >
              {isLocked && <Lock className="w-2.5 h-2.5 text-black drop-shadow" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};
