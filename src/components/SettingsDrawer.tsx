import React, { useEffect } from 'react';
import { X, Mic, Volume2, Sparkles, Shield, Cpu, Lock } from 'lucide-react';

interface SettingsDrawerProps {
  isOpen: boolean;
  selectedVoice: string;
  isPro?: boolean;
  onSelectVoice: (voice: string) => void;
  onOpenProUpgrade?: (featureLabel?: string) => void;
  onClose: () => void;
}

const VOICES = [
  {
    id: 'Aoede',
    name: 'Aoede',
    desc: 'Melodic, playful, confident & sassy (Default Zoya - Hindi/Hinglish)',
  },
  {
    id: 'Kore',
    name: 'Kore',
    desc: 'Warm, charming girlfriend persona with witty banter (Hindi)',
  },
  {
    id: 'Zephyr',
    name: 'Zephyr',
    desc: 'Bright, energetic, quick-witted sassy comebacks (Hindi)',
  },
];

export const SettingsDrawer: React.FC<SettingsDrawerProps> = ({
  isOpen,
  selectedVoice,
  isPro = false,
  onSelectVoice,
  onOpenProUpgrade,
  onClose,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/75 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-drawer-title"
    >
      <div className="w-full max-w-md bg-neutral-900 border border-white/15 rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl animate-in fade-in slide-in-from-bottom-5 duration-200">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-white/10">
          <div className="flex items-center space-x-2">
            <Cpu className="w-5 h-5 text-pink-400" />
            <h3 id="settings-drawer-title" className="text-base font-bold text-white tracking-wide">
              Zoya Neural Config
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close voice settings"
            className="p-1 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Voice Selection */}
        <div className="mt-5 space-y-3">
          <label className="text-xs uppercase font-mono tracking-wider text-white/60 flex items-center space-x-1.5">
            <Volume2 className="w-3.5 h-3.5 text-pink-400" />
            <span>Vocal Persona Profile</span>
          </label>

          <div className="space-y-2">
            {VOICES.map((v) => {
              const isVoiceLocked = !isPro && v.id !== 'Aoede';
              const handlePick = () => {
                if (isVoiceLocked) {
                  onOpenProUpgrade?.(`Pro Neural Voice: ${v.name}`);
                  return;
                }
                onSelectVoice(v.id);
              };
              return (
                <div
                  key={v.id}
                  role="button"
                  tabIndex={0}
                  aria-pressed={selectedVoice === v.id}
                  onClick={handlePick}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handlePick();
                    }
                  }}
                  className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center justify-between focus:outline-none focus:ring-2 focus:ring-pink-400 ${
                    selectedVoice === v.id
                      ? 'bg-pink-500/15 border-pink-500/60 shadow-lg shadow-pink-500/10'
                      : isVoiceLocked
                      ? 'bg-white/[0.03] border-amber-400/25 hover:border-amber-400/50'
                      : 'bg-white/5 border-white/10 hover:border-white/25 hover:bg-white/10'
                  }`}
                >
                  <div>
                    <div className="text-sm font-semibold text-white flex items-center space-x-2">
                      <span>{v.name}</span>
                      {selectedVoice === v.id && (
                        <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-pink-500/30 text-pink-300">
                          Active
                        </span>
                      )}
                      {isVoiceLocked && (
                        <span className="text-[10px] font-mono text-amber-300 flex items-center gap-1">
                          <Lock className="w-3 h-3" /> Pro ₹499
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-white/60 mt-0.5">{v.desc}</p>
                  </div>
                  <div
                    className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                      selectedVoice === v.id
                        ? 'border-pink-400 bg-pink-400'
                        : isVoiceLocked
                        ? 'border-amber-400/50'
                        : 'border-white/30'
                    }`}
                  >
                    {selectedVoice === v.id ? (
                      <div className="w-1.5 h-1.5 rounded-full bg-black" />
                    ) : isVoiceLocked ? (
                      <Lock className="w-2.5 h-2.5 text-amber-300" />
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Technical Architecture Info */}
        <div className="mt-5 p-3.5 rounded-xl bg-black/40 border border-white/10 text-xs font-mono space-y-2">
          <div className="text-white/40 uppercase tracking-widest text-[10px] flex items-center gap-1">
            <Shield className="w-3 h-3 text-emerald-400" /> Live Protocol
            Architecture
          </div>
          <div className="flex justify-between text-white/70">
            <span>Model:</span>
            <span className="text-pink-400">gemini-3.1-flash-live-preview</span>
          </div>
          <div className="flex justify-between text-white/70">
            <span>Language (Bhasha):</span>
            <span className="text-emerald-400 font-bold">Hamesha Hindi (Strict)</span>
          </div>
          <div className="flex justify-between text-white/70">
            <span>Mic Stream (PCM16):</span>
            <span className="text-cyan-400">16,000 Hz Mono</span>
          </div>
          <div className="flex justify-between text-white/70">
            <span>Audio Playback:</span>
            <span className="text-emerald-400">24,000 Hz Web Audio</span>
          </div>
          <div className="flex justify-between text-white/70">
            <span>Interaction Mode:</span>
            <span className="text-amber-400">Strict Voice-to-Voice</span>
          </div>
          <div className="flex justify-between text-white/70">
            <span>Interruption Cutoff:</span>
            <span className="text-rose-400">Real-time VAD</span>
          </div>
        </div>

        {/* Done Button */}
        <button
          onClick={onClose}
          className="mt-6 w-full py-3 rounded-xl bg-gradient-to-r from-pink-500 to-rose-500 text-white font-semibold text-sm shadow-lg shadow-pink-500/25 hover:opacity-95 active:scale-[0.98] transition-all"
        >
          Confirm & Save
        </button>
      </div>
    </div>
  );
};
