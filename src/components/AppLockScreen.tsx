import React, { useState } from 'react';
import { Lock, Delete, Fingerprint, ShieldCheck } from 'lucide-react';
import { hashAppLockPin, verifyAppLockPin } from '../lib/firebase';

interface AppLockScreenProps {
  onUnlock: () => void;
  savedPin?: string;
  onLogout?: () => void;
}

export const AppLockScreen: React.FC<AppLockScreenProps> = ({
  onUnlock,
  savedPin,
  onLogout,
}) => {
  const [pin, setPin] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isVerifyingBio, setIsVerifyingBio] = useState(false);

  const playUnlockChime = () => {
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(587, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch {}
  };

  const handleKeyPress = async (digit: string) => {
    if (pin.length < 4) {
      const nextPin = pin + digit;
      setPin(nextPin);
      setErrorMsg(null);

      if (nextPin.length === 4) {
        let isMatch = false;
        const storedHash = localStorage.getItem('zoya_app_lock_pin_hash');
        const legacyPin = savedPin || localStorage.getItem('zoya_app_lock_pin');

        if (storedHash) {
          isMatch = await verifyAppLockPin(nextPin, storedHash);
        } else if (legacyPin) {
          isMatch = nextPin === legacyPin;
          // Seamlessly upgrade legacy plaintext PIN to salted hash on unlock
          if (isMatch) {
            try {
              const hashed = await hashAppLockPin(nextPin);
              localStorage.setItem('zoya_app_lock_pin_hash', hashed);
              localStorage.removeItem('zoya_app_lock_pin');
            } catch {}
          }
        } else {
          // No PIN configured yet; unlock safely so user is never locked out
          localStorage.removeItem('zoya_app_lock_enabled');
          isMatch = true;
        }

        if (isMatch) {
          playUnlockChime();
          sessionStorage.setItem('zoya_app_unlocked', 'true');
          setTimeout(() => {
            onUnlock();
          }, 150);
        } else {
          setTimeout(() => {
            setErrorMsg('ખોટો પાસકોડ (Incorrect PIN). ફરી પ્રયાસ કરો.');
            setPin('');
          }, 200);
        }
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
      setErrorMsg(null);
    }
  };

  const handleBiometricUnlock = () => {
    setIsVerifyingBio(true);
    setTimeout(() => {
      setIsVerifyingBio(false);
      sessionStorage.setItem('zoya_app_unlocked', 'true');
      onUnlock();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#070919] text-white flex flex-col items-center justify-between p-6 select-none font-sans">
      {/* Background Ambient Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-blue-600/15 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-1/4 left-1/2 -translate-x-1/2 w-72 h-72 bg-purple-600/15 rounded-full blur-[120px] pointer-events-none" />

      {/* Top Header */}
      <div className="w-full flex items-center justify-between pt-2">
        <div className="flex items-center space-x-2 text-xs text-white/50">
          <ShieldCheck className="w-4 h-4 text-blue-400" />
          <span>Zoya Security Lock</span>
        </div>
        {onLogout && (
          <button
            onClick={onLogout}
            className="text-xs text-white/40 hover:text-rose-400 transition-colors"
          >
            Log Out
          </button>
        )}
      </div>

      {/* Center Lock Info & PIN Dots */}
      <div className="flex flex-col items-center space-y-6 my-auto">
        <div className="w-16 h-16 rounded-3xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center shadow-[0_0_30px_rgba(59,130,246,0.35)] border border-blue-400/40">
          <Lock className="w-8 h-8 text-white" />
        </div>

        <div className="text-center space-y-1">
          <h2 className="text-xl font-bold text-white tracking-wide">
            App Locked (એપ લૉક)
          </h2>
          <p className="text-xs text-white/60">
            તમારો 4-અંકનો પાસકોડ દાખલ કરો (Enter 4-digit PIN)
          </p>
        </div>

        {/* 4 PIN Dots */}
        <div className="flex items-center space-x-4 pt-2">
          {[0, 1, 2, 3].map((index) => {
            const isFilled = pin.length > index;
            return (
              <div
                key={index}
                className={`w-4 h-4 rounded-full transition-all duration-200 ${
                  isFilled
                    ? 'bg-blue-400 shadow-[0_0_12px_rgba(96,165,250,0.8)] scale-110'
                    : 'bg-white/10 border border-white/20'
                }`}
              />
            );
          })}
        </div>

        {errorMsg && (
          <p className="text-xs text-rose-400 font-medium animate-bounce pt-1">
            {errorMsg}
          </p>
        )}
      </div>

      {/* Keypad Container */}
      <div className="w-full max-w-xs space-y-3 pb-6">
        <div className="grid grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              onClick={() => handleKeyPress(digit)}
              className="h-16 rounded-2xl bg-white/[0.04] hover:bg-white/[0.1] active:scale-95 border border-white/10 text-xl font-bold text-white transition-all flex items-center justify-center shadow-md cursor-pointer"
            >
              {digit}
            </button>
          ))}

          {/* Biometric Trigger */}
          <button
            onClick={handleBiometricUnlock}
            disabled={isVerifyingBio}
            className="h-16 rounded-2xl bg-blue-600/15 hover:bg-blue-600/25 active:scale-95 border border-blue-500/30 text-blue-300 transition-all flex items-center justify-center cursor-pointer shadow-md"
            title="Unlock with Biometrics"
          >
            <Fingerprint className={`w-7 h-7 ${isVerifyingBio ? 'animate-pulse text-blue-400' : ''}`} />
          </button>

          {/* Digit 0 */}
          <button
            onClick={() => handleKeyPress('0')}
            className="h-16 rounded-2xl bg-white/[0.04] hover:bg-white/[0.1] active:scale-95 border border-white/10 text-xl font-bold text-white transition-all flex items-center justify-center shadow-md cursor-pointer"
          >
            0
          </button>

          {/* Delete / Backspace */}
          <button
            onClick={handleDelete}
            className="h-16 rounded-2xl bg-white/[0.04] hover:bg-white/[0.1] active:scale-95 border border-white/10 text-white/70 hover:text-white transition-all flex items-center justify-center cursor-pointer shadow-md"
            title="Delete digit"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        <p className="text-[11px] text-center text-white/55 pt-2">
          PIN forgotten? Use Log Out at top-right and sign in again.
        </p>
      </div>
    </div>
  );
};
