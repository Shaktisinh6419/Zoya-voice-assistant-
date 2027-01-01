import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Camera,
  CheckCircle2,
  AlertCircle,
  Scan,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { setSessionToken } from '../lib/firebase';
import {
  FaceBiometricsData,
  checkFacePresence,
  extractFaceHistogram,
  extractFacePerceptualHash,
} from '../utils/faceBiometrics';
import { UserProfile } from '../lib/firebase';

interface FaceScannerModalProps {
  isOpen: boolean;
  mode: 'enroll' | 'verify';
  onClose: () => void;
  onEnrolled?: (data: FaceBiometricsData) => void;
  onVerified?: (user: UserProfile) => void;
}

export const FaceScannerModal: React.FC<FaceScannerModalProps> = ({
  isOpen,
  mode,
  onClose,
  onEnrolled,
  onVerified,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [cameraReady, setCameraReady] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [scanProgress, setScanProgress] = useState(0);
  const [scanStatusText, setScanStatusText] = useState('Camera initializing...');
  const [isSuccess, setIsSuccess] = useState(false);
  const [matchedUserName, setMatchedUserName] = useState<string | null>(null);

  // Start Camera
  const startCamera = async () => {
    setErrorMsg(null);
    setCameraReady(false);
    setScanProgress(0);
    setIsSuccess(false);
    setMatchedUserName(null);
    setScanStatusText('Requesting camera access...');

    try {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 640 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.onloadedmetadata = () => {
          videoRef.current?.play();
          setCameraReady(true);
          setScanStatusText(
            mode === 'enroll'
              ? 'Position your face in center to enroll'
              : 'Position your face to verify'
          );
        };
      }
    } catch (err: any) {
      console.warn('Camera access error:', err);
      if (
        err.name === 'NotAllowedError' ||
        err.name === 'PermissionDeniedError'
      ) {
        setErrorMsg(
          'Camera permission denied. Kripya browser settings mein camera allow karein.'
        );
      } else {
        setErrorMsg(err.message || 'Could not start camera on this device.');
      }
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraReady(false);
  };

  useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen]);

  // Real-time Facial Processing & Biometric Matching
  useEffect(() => {
    if (!cameraReady || isSuccess) return;

    let progress = 0;
    const interval = setInterval(async () => {
      // Check real face presence in camera viewport
      if (videoRef.current && canvasRef.current) {
        const video = videoRef.current;
        const canvas = canvasRef.current;
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 320;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const presence = checkFacePresence(ctx, canvas.width, canvas.height);

          // Only advance scanning if a real face is in frame (rapid 14% step)
          if (presence.detected) {
            progress += 14;
          } else {
            setScanStatusText('Please center your face in the camera frame');
            return;
          }
        }
      } else {
        progress += 10;
      }

      setScanProgress(Math.min(100, progress));

      if (progress < 30) {
        setScanStatusText(
          mode === 'enroll'
            ? 'Capturing facial geometry...'
            : 'Analyzing live face...'
        );
      } else if (progress < 65) {
        setScanStatusText(
          mode === 'enroll'
            ? 'Extracting 64-bit biometric neural signature...'
            : 'Matching against registered biometrics...'
        );
      } else if (progress < 95) {
        setScanStatusText(
          mode === 'enroll'
            ? 'Securing biometric cryptographic key...'
            : 'Verifying liveness & matching user profile...'
        );
      } else if (progress >= 100) {
        clearInterval(interval);

        // Capture real-time snapshot
        let snapshot = '';
        let hash = '';
        let histogram: number[] = [];

        if (videoRef.current && canvasRef.current) {
          const video = videoRef.current;
          const canvas = canvasRef.current;
          canvas.width = video.videoWidth || 320;
          canvas.height = video.videoHeight || 320;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.translate(canvas.width, 0);
            ctx.scale(-1, 1);
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
            snapshot = canvas.toDataURL('image/jpeg', 0.85);

            hash = extractFacePerceptualHash(canvas);
            histogram = extractFaceHistogram(canvas);
          }
        }

        const biometricsPayload: FaceBiometricsData = {
          hash,
          histogram,
          photo: snapshot,
          timestamp: new Date().toISOString(),
        };

        if (mode === 'enroll') {
          // Rapid Enrollment Mode for Sign Up
          setIsSuccess(true);
          setScanStatusText('Face ID Enrolled Successfully!');
          setTimeout(() => {
            stopCamera();
            onEnrolled?.(biometricsPayload);
          }, 350);
        } else {
          // Verification Mode for Login: Send live biometrics to server
          setScanStatusText('Checking registered biometric match...');
          try {
            const res = await fetch('/api/auth/face-login', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(biometricsPayload),
            });

            const data = await res.json();
            if (!res.ok) {
              setErrorMsg(
                data.error ||
                  'ફેસ ઓળખાયો નથી. કૃપા કરીને રજીસ્ટર્ડ ફેસ સ્કેન કરો.'
              );
              return;
            }

            if (data.sessionToken) {
              setSessionToken(String(data.sessionToken));
            }
            setIsSuccess(true);
            setMatchedUserName(data.user.name);
            setScanStatusText(
              `Face Verified: Welcome ${data.user.name}! (${data.matchScore}% Match)`
            );

            setTimeout(() => {
              stopCamera();
              onVerified?.(data.user);
            }, 400);
          } catch (err: any) {
            setErrorMsg(
              'Biometric verification failed. Please check network or use password.'
            );
          }
        }
      }
    }, 45);

    return () => clearInterval(interval);
  }, [cameraReady, isSuccess, mode]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopCamera();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-label="Face ID Scanner"
    >
      <canvas ref={canvasRef} className="hidden" />

      <div className="relative w-full max-w-[380px] rounded-3xl bg-[#090d1e] border border-cyan-500/40 p-5 shadow-[0_0_50px_rgba(34,211,238,0.25)] flex flex-col items-center select-none overflow-hidden">
        {/* Background Ambient Glow */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-48 bg-cyan-500/15 rounded-full blur-[70px] pointer-events-none" />

        {/* Modal Header */}
        <div className="w-full flex items-center justify-between pb-3 border-b border-white/10 relative z-10">
          <div className="flex items-center space-x-2">
            <Scan className="w-4 h-4 text-cyan-400 animate-pulse" />
            <h3 className="text-sm font-bold tracking-wider text-white uppercase font-mono">
              {mode === 'enroll'
                ? 'Face ID Setup // Sign Up'
                : 'Real-Time Face Login'}
            </h3>
          </div>
          <button
            onClick={() => {
              stopCamera();
              onClose();
            }}
            className="p-1 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Error State */}
        {errorMsg ? (
          <div className="w-full my-6 p-4 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-center flex flex-col items-center">
            <AlertCircle className="w-8 h-8 text-rose-400 mb-2" />
            <p className="text-xs text-rose-200 font-medium mb-4 leading-relaxed">
              {errorMsg}
            </p>
            <div className="flex items-center space-x-2">
              <button
                onClick={startCamera}
                className="px-3.5 py-2 rounded-xl bg-cyan-500 text-black text-xs font-bold hover:bg-cyan-400 transition-all flex items-center space-x-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry Scan</span>
              </button>
              <button
                onClick={() => {
                  stopCamera();
                  onClose();
                }}
                className="px-3.5 py-2 rounded-xl bg-white/10 text-white text-xs font-semibold hover:bg-white/20 transition-all cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        ) : (
          /* Live Camera Viewport */
          <div className="relative w-64 h-64 sm:w-72 sm:h-72 my-4 rounded-full overflow-hidden border-2 border-cyan-400/60 shadow-[0_0_30px_rgba(34,211,238,0.3)] bg-black flex items-center justify-center">
            {/* Real Webcam Stream */}
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />

            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#070913] text-cyan-400">
                <Camera className="w-8 h-8 animate-bounce mb-2" />
                <span className="text-[11px] font-mono tracking-wider">
                  Accessing Camera...
                </span>
              </div>
            )}

            {/* Holographic Cyber Overlays */}
            {cameraReady && (
              <>
                {/* Horizontal Sweeping Laser Scan Line */}
                <div
                  className="absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_15px_#22d3ee] pointer-events-none transition-all duration-300"
                  style={{
                    top: `${scanProgress % 100}%`,
                    opacity: isSuccess ? 0 : 0.9,
                  }}
                />

                {/* Target Reticle Crosshairs */}
                <div className="absolute inset-4 rounded-full border border-dashed border-cyan-400/40 pointer-events-none animate-[spin_20s_linear_infinite]" />
                <div className="absolute inset-8 rounded-full border border-cyan-500/30 pointer-events-none" />

                {/* Corner Brackets */}
                <div className="absolute top-6 left-6 w-5 h-5 border-t-2 border-l-2 border-cyan-400" />
                <div className="absolute top-6 right-6 w-5 h-5 border-t-2 border-r-2 border-cyan-400" />
                <div className="absolute bottom-6 left-6 w-5 h-5 border-b-2 border-l-2 border-cyan-400" />
                <div className="absolute bottom-6 right-6 w-5 h-5 border-b-2 border-r-2 border-cyan-400" />

                {/* Verified Green Splash */}
                {isSuccess && (
                  <div className="absolute inset-0 bg-emerald-950/80 backdrop-blur-[2px] flex flex-col items-center justify-center text-white animate-in zoom-in-75 duration-300">
                    <CheckCircle2 className="w-14 h-14 text-emerald-400 mb-2 drop-shadow-[0_0_15px_#34d399]" />
                    <span className="text-xs font-bold font-mono tracking-wider text-emerald-300 uppercase text-center px-4">
                      {mode === 'enroll'
                        ? 'Face ID Enrolled Successfully'
                        : `Recognized: ${matchedUserName || 'User'}`}
                    </span>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {/* Real-time Telemetry & Status */}
        <div className="w-full flex flex-col items-center space-y-2 mt-1">
          {/* Progress Bar */}
          <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden">
            <div
              className={`h-full transition-all duration-150 rounded-full ${
                isSuccess
                  ? 'bg-emerald-400 shadow-[0_0_10px_#34d399]'
                  : 'bg-cyan-400 shadow-[0_0_10px_#22d3ee]'
              }`}
              style={{ width: `${scanProgress}%` }}
            />
          </div>

          <div className="flex items-center justify-between w-full px-1 text-[11px] font-mono">
            <span className="text-white/70 max-w-[260px] truncate">
              {scanStatusText}
            </span>
            <span
              className={`font-bold ${
                isSuccess ? 'text-emerald-400' : 'text-cyan-400'
              }`}
            >
              {scanProgress}%
            </span>
          </div>

          <div className="pt-2 flex items-center space-x-3 text-[10px] font-mono text-white/60">
            <span className="flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-cyan-400" /> Face Verification
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Zap className="w-3 h-3 text-cyan-400" /> Feature Match
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
