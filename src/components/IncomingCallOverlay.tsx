import React, { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2, Radio } from 'lucide-react';
import { SessionState } from '../services/liveSession';

export interface IncomingCallData {
  id: string;
  callerName: string;
  callerPhone: string;
}

interface IncomingCallOverlayProps {
  incomingCall: IncomingCallData | null;
  callPhase: 'ringing' | 'answered';
  sessionState: SessionState;
  isMuted: boolean;
  onAnswer: () => void;
  onReject: () => void;
  onEndActiveCall: (durationSec: number) => void;
  onToggleMute: () => void;
  onAskZoyaAnnounce: (callerName: string, callerPhone: string) => void;
}

function formatTimer(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const IncomingCallOverlay: React.FC<IncomingCallOverlayProps> = ({
  incomingCall,
  callPhase,
  sessionState,
  isMuted,
  onAnswer,
  onReject,
  onEndActiveCall,
  onToggleMute,
  onAskZoyaAnnounce,
}) => {
  const [activeSeconds, setActiveSeconds] = useState(0);
  const [heardTranscript, setHeardTranscript] = useState<string | null>(null);
  const ringIntervalRef = useRef<number | null>(null);
  const announcedIdRef = useRef<string | null>(null);

  // Ringtone loop + Zoya voice announcement while ringing
  useEffect(() => {
    if (!incomingCall || callPhase !== 'ringing') {
      if (ringIntervalRef.current) {
        clearInterval(ringIntervalRef.current);
        ringIntervalRef.current = null;
      }
      return;
    }

    const playRingBurst = () => {
      try {
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        [0, 0.28].forEach((offset) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(523.25, now + offset);
          osc.frequency.setValueAtTime(659.25, now + offset + 0.08);
          gain.gain.setValueAtTime(0.08, now + offset);
          gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.22);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + offset);
          osc.stop(now + offset + 0.24);
        });
      } catch {}
    };

    playRingBurst();
    ringIntervalRef.current = window.setInterval(playRingBurst, 2200);

    // Announce caller once per incoming call id
    if (announcedIdRef.current !== incomingCall.id) {
      announcedIdRef.current = incomingCall.id;
      onAskZoyaAnnounce(incomingCall.callerName, incomingCall.callerPhone);

      // Browser SpeechSynthesis fallback when Gemini Live audio is disconnected
      if (sessionState === 'disconnected' && typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
          const utter = new SpeechSynthesisUtterance(
            `Incoming call from ${incomingCall.callerName}. Answer karoon ya Cut kar doon?`
          );
          utter.lang = 'hi-IN';
          utter.rate = 1.02;
          window.speechSynthesis.speak(utter);
        } catch {}
      }
    }

    // Optional browser speech recognition fallback when Gemini Live is disconnected
    let recognition: any = null;
    if (sessionState === 'disconnected') {
      try {
        const SpeechRec =
          (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (SpeechRec) {
          recognition = new SpeechRec();
          recognition.lang = 'en-IN';
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.onresult = (event: any) => {
            const latest = event.results[event.results.length - 1];
            const transcript = String(latest?.[0]?.transcript || '').trim().toLowerCase();
            if (!transcript) return;
            setHeardTranscript(transcript);

            if (
              /\b(cut|reject|decline|cancel|kaat|band|mat uthao|nahi|no)\b/.test(transcript)
            ) {
              try {
                recognition.stop();
              } catch {}
              onReject();
            } else if (
              /\b(answer|pick|receive|uthao|utha|yes|haan|hello)\b/.test(transcript)
            ) {
              try {
                recognition.stop();
              } catch {}
              onAnswer();
            }
          };
          recognition.start();
        }
      } catch {}
    }

    return () => {
      if (ringIntervalRef.current) {
        clearInterval(ringIntervalRef.current);
        ringIntervalRef.current = null;
      }
      if (recognition) {
        try {
          recognition.stop();
        } catch {}
      }
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        try {
          window.speechSynthesis.cancel();
        } catch {}
      }
    };
  }, [incomingCall?.id, callPhase, sessionState]);

  // Active call timer when answered
  useEffect(() => {
    if (!incomingCall || callPhase !== 'answered') {
      setActiveSeconds(0);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveSeconds((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [incomingCall?.id, callPhase]);

  if (!incomingCall) return null;

  return (
    <div
      className="fixed inset-0 z-[60] bg-[#040714]/95 backdrop-blur-2xl text-white flex flex-col items-center justify-between px-6 py-12"
      role="dialog"
      aria-modal="true"
      aria-label="Incoming Call"
    >
      <div className="flex items-center gap-2 text-xs font-mono text-emerald-300/90">
        <Radio className="w-4 h-4" />
        <span>
          {callPhase === 'ringing'
            ? 'Zoya Incoming Call Assistant'
            : 'Call Connected'}
        </span>
      </div>

      {/* Caller Card */}
      <div className="flex flex-col items-center text-center my-auto max-w-sm">
        <div className="relative mb-6">
          <div className="w-28 h-28 rounded-full bg-gradient-to-tr from-emerald-500 via-teal-500 to-cyan-500 flex items-center justify-center text-4xl font-bold shadow-[0_0_50px_rgba(16,185,129,0.4)]">
            {incomingCall.callerName.trim().charAt(0).toUpperCase()}
          </div>
          {callPhase === 'ringing' && (
            <span className="absolute -inset-3 rounded-full border-2 border-emerald-400/50 animate-ping pointer-events-none" />
          )}
        </div>

        <h2 className="text-2xl font-bold text-white tracking-tight">
          {incomingCall.callerName}
        </h2>
        <p className="mt-1 text-base font-mono tabular-nums text-white/75">
          {incomingCall.callerPhone}
        </p>

        {callPhase === 'ringing' ? (
          <div className="mt-5 p-3.5 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <p className="text-xs font-semibold text-pink-300 flex items-center justify-center gap-1.5">
              <Volume2 className="w-4 h-4" />
              <span>Zoya: “Incoming call! Answer karoon ya Cut kar doon?”</span>
            </p>
            <p className="text-[11px] text-white/60">
              મોઢેથી બોલો: <strong className="text-emerald-300">“Answer”</strong> અથવા{' '}
              <strong className="text-rose-300">“Cut kar”</strong>
            </p>
            {heardTranscript && (
              <p className="text-[11px] text-white/50 font-mono truncate">
                Heard: “{heardTranscript}”
              </p>
            )}
          </div>
        ) : (
          <p className="mt-3 text-lg font-mono tabular-nums text-emerald-400 font-bold">
            {formatTimer(activeSeconds)}
          </p>
        )}
      </div>

      {/* Bottom Answer / Cut Action Buttons */}
      {callPhase === 'ringing' ? (
        <div className="w-full max-w-sm grid grid-cols-2 gap-4">
          <button
            type="button"
            onClick={onReject}
            className="min-h-[60px] rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xl shadow-rose-600/30 active:scale-95 transition-transform cursor-pointer"
          >
            <PhoneOff className="w-5 h-5" />
            <span>Cut / Reject</span>
          </button>

          <button
            type="button"
            onClick={onAnswer}
            className="min-h-[60px] rounded-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xl shadow-emerald-600/30 active:scale-95 transition-transform cursor-pointer"
          >
            <Phone className="w-5 h-5" />
            <span>Answer</span>
          </button>
        </div>
      ) : (
        <div className="w-full max-w-sm flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[56px] min-w-[56px] px-5 rounded-full border flex flex-col items-center justify-center gap-1 cursor-pointer ${
              isMuted
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                : 'bg-white/10 border-white/15 text-white'
            }`}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            <span className="text-[11px] font-medium">
              {isMuted ? 'Unmute' : 'Mute'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onEndActiveCall(activeSeconds)}
            className="min-h-[60px] px-8 rounded-full bg-rose-600 hover:bg-rose-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-xl shadow-rose-600/30 cursor-pointer"
          >
            <PhoneOff className="w-5 h-5" />
            <span>End Call</span>
          </button>
        </div>
      )}
    </div>
  );
};
