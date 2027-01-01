import React, { useEffect, useRef } from 'react';
import { SessionState, ThemeMood } from '../services/liveSession';

interface HologramOrbProps {
  state: SessionState;
  mood: ThemeMood;
  userVolume: number;
  assistantVolume: number;
  emotion: string | null;
  onOrbClick: () => void;
}

const MOOD_COLORS: Record<
  ThemeMood,
  {
    primary: string;
    secondary: string;
    accent: string;
    glow: string;
    ring: string;
  }
> = {
  neon_rose: {
    primary: '#ff1493',
    secondary: '#ec4899',
    accent: '#f43f5e',
    glow: 'rgba(255, 20, 147, 0.45)',
    ring: 'rgba(244, 63, 94, 0.6)',
  },
  cyber_cyan: {
    primary: '#00f2fe',
    secondary: '#06b6d4',
    accent: '#3b82f6',
    glow: 'rgba(0, 242, 254, 0.45)',
    ring: 'rgba(6, 182, 212, 0.6)',
  },
  electric_violet: {
    primary: '#c084fc',
    secondary: '#a855f7',
    accent: '#7c3aed',
    glow: 'rgba(168, 85, 247, 0.45)',
    ring: 'rgba(192, 132, 252, 0.6)',
  },
  emerald_matrix: {
    primary: '#00ff87',
    secondary: '#10b981',
    accent: '#059669',
    glow: 'rgba(0, 255, 135, 0.45)',
    ring: 'rgba(16, 185, 129, 0.6)',
  },
  solar_gold: {
    primary: '#fbbf24',
    secondary: '#f59e0b',
    accent: '#f97316',
    glow: 'rgba(245, 158, 11, 0.45)',
    ring: 'rgba(251, 191, 36, 0.6)',
  },
};

export const HologramOrb: React.FC<HologramOrbProps> = ({
  state,
  mood,
  userVolume,
  assistantVolume,
  emotion,
  onOrbClick,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const colors = MOOD_COLORS[mood] || MOOD_COLORS.neon_rose;

  const stateRef = useRef(state);
  stateRef.current = state;
  const userVolRef = useRef(userVolume);
  userVolRef.current = userVolume;
  const asstVolRef = useRef(assistantVolume);
  asstVolRef.current = assistantVolume;
  const colorsRef = useRef(colors);
  colorsRef.current = colors;

  // Render animated canvas waveform & particle halo around orb with persistent 60fps loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let angle = 0;
    const numPoints = 64;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;
      const baseRadius = 85;

      const currentState = stateRef.current;
      const currentColors = colorsRef.current;

      ctx.clearRect(0, 0, width, height);

      // Select active volume based on state
      const activeVol =
        currentState === 'speaking'
          ? asstVolRef.current
          : currentState === 'listening'
          ? userVolRef.current
          : 0;

      // Draw pulsating aura waves
      angle += currentState === 'connecting' ? 0.08 : currentState === 'speaking' ? 0.04 : 0.02;

      // Draw circular waveform
      ctx.beginPath();
      for (let i = 0; i <= numPoints; i++) {
        const theta = (i / numPoints) * Math.PI * 2;
        // Harmonic noise simulation
        const wave =
          Math.sin(theta * 6 + angle * 2) * 6 * activeVol +
          Math.cos(theta * 10 - angle * 3) * 4 * activeVol +
          Math.sin(theta * 3 + angle) * 8 * (currentState === 'connecting' ? 0.8 : activeVol);

        const r = baseRadius + wave + (currentState === 'speaking' ? activeVol * 25 : activeVol * 15);
        const x = centerX + Math.cos(theta) * r;
        const y = centerY + Math.sin(theta) * r;

        if (i === 0) {
          ctx.moveTo(x, y);
        } else {
          ctx.lineTo(x, y);
        }
      }
      ctx.closePath();

      // Glow gradient stroke
      ctx.strokeStyle = currentColors.primary;
      ctx.lineWidth = currentState === 'speaking' ? 3.5 : 2;
      ctx.shadowBlur = 18 + activeVol * 25;
      ctx.shadowColor = currentColors.primary;
      ctx.stroke();

      // Outer ripple ring when active
      if (activeVol > 0.1 || currentState === 'speaking') {
        ctx.beginPath();
        const outerR = baseRadius + 28 + activeVol * 40;
        ctx.arc(centerX, centerY, outerR, 0, Math.PI * 2);
        ctx.strokeStyle = currentColors.secondary;
        ctx.lineWidth = 1.5;
        ctx.globalAlpha = Math.min(0.7, activeVol * 1.2);
        ctx.stroke();
        ctx.globalAlpha = 1.0;
      }

      // Orbital cyber ticks
      ctx.save();
      ctx.translate(centerX, centerY);
      ctx.rotate(angle * 0.5);
      const tickCount = 24;
      for (let i = 0; i < tickCount; i++) {
        const tickAngle = (i / tickCount) * Math.PI * 2;
        const tickR1 = baseRadius + 18;
        const tickR2 = tickR1 + (i % 4 === 0 ? 8 : 4);
        ctx.beginPath();
        ctx.moveTo(Math.cos(tickAngle) * tickR1, Math.sin(tickAngle) * tickR1);
        ctx.lineTo(Math.cos(tickAngle) * tickR2, Math.sin(tickAngle) * tickR2);
        ctx.strokeStyle = currentColors.secondary;
        ctx.lineWidth = i % 4 === 0 ? 2 : 1;
        ctx.globalAlpha = i % 2 === 0 ? 0.6 : 0.25;
        ctx.stroke();
      }
      ctx.restore();

      animId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animId);
    };
  }, []);

  // Dynamic scale calculation for the 3D orb center
  const dynamicScale =
    state === 'speaking'
      ? 1 + assistantVolume * 0.35
      : state === 'listening'
      ? 1 + userVolume * 0.25
      : state === 'connecting'
      ? 1.05
      : 1;

  return (
    <div className="relative flex flex-col items-center justify-center select-none">
      {/* Emotion Bubble Indicator */}
      {emotion && (
        <div
          className="absolute -top-12 z-30 px-3.5 py-1 rounded-full text-xs font-semibold tracking-wide border shadow-lg backdrop-blur-md animate-bounce"
          style={{
            borderColor: colors.primary,
            backgroundColor: 'rgba(15, 12, 25, 0.85)',
            color: colors.primary,
            boxShadow: `0 0 20px ${colors.glow}`,
          }}
        >
          <span className="mr-1.5">
            {emotion === 'wink' && '😉'}
            {emotion === 'smirk' && '😏'}
            {emotion === 'tease' && '💅'}
            {emotion === 'laugh' && '🤭'}
            {emotion === 'love' && '💖'}
            {emotion === 'sassy' && '✨'}
            {emotion === 'surprised' && '😲'}
          </span>
          <span className="capitalize">{emotion}</span>
        </div>
      )}

      {/* Hologram Stage Container */}
      <div
        onClick={onOrbClick}
        className="relative w-72 h-72 sm:w-80 sm:h-80 flex items-center justify-center cursor-pointer group"
      >
        {/* Background Ambient Glow Flare */}
        <div
          className="absolute inset-4 rounded-full transition-all duration-700 pointer-events-none"
          style={{
            background: `radial-gradient(circle, ${colors.glow} 0%, transparent 70%)`,
            transform: `scale(${dynamicScale * 1.2})`,
            opacity: state === 'disconnected' ? 0.35 : 0.85,
          }}
        />

        {/* Real-time HTML5 Canvas Visualizer */}
        <canvas
          ref={canvasRef}
          width={360}
          height={360}
          className="absolute inset-0 w-full h-full pointer-events-none z-10"
        />

        {/* Counter-rotating Gyroscopic Outer Ring */}
        <div
          className={`absolute w-60 h-60 sm:w-68 sm:h-68 rounded-full border border-dashed transition-all duration-1000 ${
            state === 'connecting'
              ? 'animate-spin'
              : state === 'speaking'
              ? 'animate-[spin_10s_linear_infinite]'
              : 'animate-[spin_24s_linear_infinite]'
          }`}
          style={{
            borderColor: colors.ring,
            borderWidth: '1.5px',
            opacity: state === 'disconnected' ? 0.3 : 0.7,
          }}
        />

        {/* Inner Gyroscopic Ring */}
        <div
          className={`absolute w-48 h-48 sm:w-54 sm:h-54 rounded-full border transition-all duration-700 ${
            state === 'connecting'
              ? 'animate-[spin_3s_linear_infinite_reverse]'
              : state === 'speaking'
              ? 'animate-[spin_7s_linear_infinite_reverse]'
              : 'animate-[spin_18s_linear_infinite_reverse]'
          }`}
          style={{
            borderColor: `${colors.secondary}55`,
            borderTopColor: colors.primary,
            borderBottomColor: colors.accent,
            borderWidth: '2px',
          }}
        />

        {/* Center Holographic Core Orb */}
        <div
          className="relative w-36 h-36 sm:w-40 sm:h-40 rounded-full flex items-center justify-center transition-transform duration-150 ease-out z-20 shadow-2xl"
          style={{
            transform: `scale(${dynamicScale})`,
            background: `radial-gradient(circle at 35% 35%, ${colors.primary} 0%, ${colors.secondary} 45%, #090615 100%)`,
            boxShadow: `0 0 45px ${colors.glow}, inset 0 0 25px rgba(255,255,255,0.4)`,
          }}
        >
          {/* Glass Specular Glint */}
          <div className="absolute top-3 left-6 w-12 h-6 bg-white/35 rounded-full blur-[3px] rotate-[-25deg] pointer-events-none" />

          {/* Core State Icon / Waveform */}
          <div className="relative z-10 flex flex-col items-center justify-center text-white">
            {state === 'disconnected' && (
              <div className="flex flex-col items-center text-white/90 group-hover:scale-110 transition-transform">
                <svg
                  className="w-10 h-10 mb-1 drop-shadow-md"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 003-3V5a3 3 0 00-6 0v6a3 3 0 003 3z"
                  />
                </svg>
                <span className="text-[10px] uppercase font-bold tracking-widest text-white/80">
                  Jagao
                </span>
              </div>
            )}

            {state === 'connecting' && (
              <div className="flex flex-col items-center">
                <div className="w-8 h-8 border-3 border-white/20 border-t-white rounded-full animate-spin mb-1" />
                <span className="text-[9px] uppercase font-bold tracking-widest text-white/90 animate-pulse">
                  Syncing
                </span>
              </div>
            )}

            {state === 'listening' && (
              <div className="flex items-center space-x-1">
                {[0.4, 0.9, 0.5, 0.8, 0.3].map((heightScale, idx) => (
                  <div
                    key={idx}
                    className="w-1.5 bg-white rounded-full transition-all duration-75"
                    style={{
                      height: `${12 + userVolume * 36 * heightScale}px`,
                      opacity: 0.85 + userVolume * 0.15,
                    }}
                  />
                ))}
              </div>
            )}

            {state === 'speaking' && (
              <div className="flex items-center space-x-1.5">
                {[0.6, 1.2, 0.8, 1.4, 0.7, 1.0].map((heightScale, idx) => (
                  <div
                    key={idx}
                    className="w-1.5 bg-white rounded-full transition-all duration-75 shadow-sm"
                    style={{
                      height: `${14 + assistantVolume * 45 * heightScale}px`,
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* State Status Badge */}
      <div className="mt-2 flex items-center space-x-2 text-xs font-mono uppercase tracking-widest">
        <span
          className="w-2 h-2 rounded-full"
          style={{
            backgroundColor:
              state === 'disconnected'
                ? '#6b7280'
                : state === 'connecting'
                ? '#eab308'
                : state === 'listening'
                ? '#10b981'
                : colors.primary,
            boxShadow:
              state !== 'disconnected'
                ? `0 0 10px ${colors.primary}`
                : undefined,
          }}
        />
        <span
          className="font-medium"
          style={{
            color: state === 'disconnected' ? '#9ca3af' : colors.primary,
          }}
        >
          {state === 'disconnected' && 'Sleep Mode // Baat karne ke liye tap karein'}
          {state === 'connecting' && 'Connection jud raha hai...'}
          {state === 'listening' && 'Sun rahi hoon... boliye!'}
          {state === 'speaking' && 'Zoya bol rahi hai...'}
        </span>
      </div>
    </div>
  );
};
