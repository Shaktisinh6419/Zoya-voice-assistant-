import React, { useEffect, useState, useRef } from 'react';
import {
  Phone,
  PhoneCall,
  PhoneOff,
  UserPlus,
  Users,
  History,
  Trash2,
  Edit3,
  Delete,
  Mic,
  MicOff,
  X,
  Grid,
  ShieldAlert,
  Loader2,
  CheckCircle2,
  Radio,
  Smartphone,
  Upload,
  Search,
  PhoneIncoming,
  ExternalLink,
} from 'lucide-react';
import {
  CallContact,
  CallLogItem,
  VoiceCallTrigger,
  buildTelHref,
  bulkSaveCallContacts,
  deleteCallContact,
  fetchCallsData,
  parseVcfContacts,
  recordCallLog,
  requestPhoneContactsPermission,
  saveCallContact,
} from '../services/callsApi';
import { SessionState } from '../services/liveSession';

interface CallsModalProps {
  isOpen: boolean;
  onClose: () => void;
  sessionState: SessionState;
  isMuted: boolean;
  onToggleZoyaCall: () => Promise<void>;
  onToggleMute: () => void;
  voiceCallTrigger: VoiceCallTrigger | null;
  onClearVoiceCallTrigger: () => void;
  onSimulateIncomingCall: (callerName: string, callerPhone: string) => void;
}

const DIALPAD_KEYS: { digit: string; sub: string }[] = [
  { digit: '1', sub: '' },
  { digit: '2', sub: 'ABC' },
  { digit: '3', sub: 'DEF' },
  { digit: '4', sub: 'GHI' },
  { digit: '5', sub: 'JKL' },
  { digit: '6', sub: 'MNO' },
  { digit: '7', sub: 'PQRS' },
  { digit: '8', sub: 'TUV' },
  { digit: '9', sub: 'WXYZ' },
  { digit: '*', sub: '' },
  { digit: '0', sub: '+' },
  { digit: '#', sub: '' },
];

const QUICK_LABELS = ['Family', 'Friend', 'Work', 'Emergency'];

function formatDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatCallTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString('en-IN', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const CallsModal: React.FC<CallsModalProps> = ({
  isOpen,
  onClose,
  sessionState,
  isMuted,
  onToggleZoyaCall,
  onToggleMute,
  voiceCallTrigger,
  onClearVoiceCallTrigger,
  onSimulateIncomingCall,
}) => {
  const [activeSubTab, setActiveSubTab] = useState<'dialpad' | 'contacts' | 'recents'>('dialpad');
  const [dialInput, setDialInput] = useState<string>('');
  const [contacts, setContacts] = useState<CallContact[]>([]);
  const [callLogs, setCallLogs] = useState<CallLogItem[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Add / Edit Contact Form State
  const [isAddingContact, setIsAddingContact] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [contactName, setContactName] = useState<string>('');
  const [contactPhone, setContactPhone] = useState<string>('');
  const [contactLabel, setContactLabel] = useState<string>('Family');
  const [contactSearch, setContactSearch] = useState<string>('');
  const [importingContacts, setImportingContacts] = useState<boolean>(false);
  const vcfInputRef = useRef<HTMLInputElement | null>(null);

  // Zoya Phone-Call Screen Mode
  const [isZoyaCallMode, setIsZoyaCallMode] = useState<boolean>(false);
  const [callSeconds, setCallSeconds] = useState<number>(0);
  const callStartedAtRef = useRef<number | null>(null);

  // Escape key support
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  // Load saved contacts & recent calls whenever modal opens
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    setLoading(true);
    setErrorMsg(null);
    fetchCallsData()
      .then((res) => {
        if (!active) return;
        setContacts(res.contacts);
        setCallLogs(res.callLogs);
      })
      .catch((err) => {
        if (!active) return;
        setErrorMsg(err?.message || 'Contacts load થઈ શક્યા નથી.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen]);

  // Handle incoming voice command when contact is missing
  useEffect(() => {
    if (!voiceCallTrigger) return;
    if (!voiceCallTrigger.found && voiceCallTrigger.target) {
      setActiveSubTab('contacts');
      setIsAddingContact(true);
      setEditingId(null);
      setContactName(voiceCallTrigger.target);
      setContactPhone('');
    }
  }, [voiceCallTrigger]);

  // Zoya Call timer
  useEffect(() => {
    if (!isZoyaCallMode || sessionState === 'disconnected') {
      setCallSeconds(0);
      return;
    }
    if (sessionState === 'listening' || sessionState === 'speaking') {
      if (!callStartedAtRef.current) {
        callStartedAtRef.current = Date.now();
      }
      const timer = setInterval(() => {
        if (callStartedAtRef.current) {
          setCallSeconds(Math.floor((Date.now() - callStartedAtRef.current) / 1000));
        }
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [isZoyaCallMode, sessionState]);

  if (!isOpen) return null;

  const playDtmfTone = (digit: string) => {
    try {
      const freqMap: Record<string, number> = {
        '1': 697,
        '2': 740,
        '3': 784,
        '4': 830,
        '5': 880,
        '6': 932,
        '7': 987,
        '8': 1046,
        '9': 1108,
        '*': 622,
        '0': 587,
        '#': 659,
        '+': 587,
      };
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freqMap[digit] || 700, ctx.currentTime);
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch {}
  };

  const handleDigitPress = (digit: string) => {
    playDtmfTone(digit);
    setDialInput((prev) => (prev.length < 18 ? prev + digit : prev));
  };

  const handleBackspace = () => {
    setDialInput((prev) => prev.slice(0, -1));
  };

  const handleLogPhoneDial = (targetName: string, phoneNumber: string) => {
    recordCallLog({
      targetName,
      phoneNumber,
      type: 'phone',
      status: 'dialed',
    })
      .then((logs) => setCallLogs(logs))
      .catch(() => {});
  };

  const handleStartZoyaCall = async () => {
    setErrorMsg(null);
    setIsZoyaCallMode(true);
    callStartedAtRef.current = null;
    if (sessionState === 'disconnected') {
      try {
        await onToggleZoyaCall();
      } catch (err: any) {
        setErrorMsg(err?.message || 'Zoya Voice Call શરૂ થઈ શક્યો નથી.');
        setIsZoyaCallMode(false);
      }
    } else {
      callStartedAtRef.current = Date.now();
    }
  };

  const handleEndZoyaCall = async () => {
    const duration = callSeconds;
    if (sessionState !== 'disconnected') {
      await onToggleZoyaCall();
    }
    setIsZoyaCallMode(false);
    callStartedAtRef.current = null;
    if (duration > 0) {
      recordCallLog({
        targetName: 'Zoya AI Voice Call',
        phoneNumber: 'Zoya Live Voice',
        type: 'zoya_voice',
        status: 'completed',
        durationSec: duration,
      })
        .then((logs) => setCallLogs(logs))
        .catch(() => {});
    }
  };

  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    setSaving(true);
    try {
      const updated = await saveCallContact({
        id: editingId || undefined,
        name: contactName,
        phone: contactPhone,
        label: contactLabel,
      });
      setContacts(updated);
      setIsAddingContact(false);
      setEditingId(null);
      setContactName('');
      setContactPhone('');
      setSuccessMsg('કોન્ટેક્ટ સેવ થઈ ગયો છે! હવે Zoya ને નામ બોલીને પણ કોલ કહી શકો છો.');
      setTimeout(() => setSuccessMsg(null), 4000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'કોન્ટેક્ટ સેવ કરવામાં ભૂલ આવી.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteContact = async (id: string) => {
    setErrorMsg(null);
    try {
      const updated = await deleteCallContact(id);
      setContacts(updated);
    } catch (err: any) {
      setErrorMsg(err?.message || 'કોન્ટેક્ટ ડિલીટ થઈ શક્યો નથી.');
    }
  };

  const handleSyncPhoneContacts = async () => {
    setErrorMsg(null);
    setSuccessMsg(null);
    setImportingContacts(true);
    try {
      const picked = await requestPhoneContactsPermission();
      if (picked.length === 0) {
        setErrorMsg('કોઈ કોન્ટેક્ટ પસંદ કરવામાં આવ્યા નથી.');
        return;
      }
      const res = await bulkSaveCallContacts(picked);
      setContacts(res.contacts);
      setSuccessMsg(
        `ફોનમાંથી ${res.addedCount + res.updatedCount} કોન્ટેક્ટ્સ સિંક થઈ ગયા! હવે નામ બોલીને Zoya થી સીધો કોલ કરો.`
      );
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg(err?.message || 'ફોન કોન્ટેક્ટ્સ સિંક થઈ શક્યા નથી.');
    } finally {
      setImportingContacts(false);
    }
  };

  const handleVcfFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setErrorMsg(null);
    setSuccessMsg(null);
    setImportingContacts(true);
    try {
      const text = await file.text();
      const parsed = parseVcfContacts(text);
      if (parsed.length === 0) {
        setErrorMsg('આ ફાઇલમાંથી કોઈ માન્ય નામ અને નંબર મળ્યા નથી.');
        return;
      }
      const res = await bulkSaveCallContacts(parsed);
      setContacts(res.contacts);
      setSuccessMsg(
        `${res.addedCount} નવા અને ${res.updatedCount} અપડેટ કોન્ટેક્ટ્સ ઇમ્પોર્ટ થઈ ગયા! હવે Zoya ને નામ બોલીને કોલ કહી શકો છો.`
      );
      setTimeout(() => setSuccessMsg(null), 5000);
    } catch (err: any) {
      setErrorMsg(err?.message || '.vcf ફાઇલ વાંચવામાં ભૂલ આવી.');
    } finally {
      setImportingContacts(false);
    }
  };

  const dialTelHref = buildTelHref(dialInput);
  const matchingContactForInput = contacts.find(
    (c) => buildTelHref(c.phone) === dialTelHref && dialTelHref !== null
  );

  // Full Phone-Call Screen when Calling Zoya
  if (isZoyaCallMode) {
    return (
      <div
        className="fixed inset-0 z-50 bg-[#050816]/98 backdrop-blur-2xl text-white flex flex-col items-center justify-between px-6 py-10"
        role="dialog"
        aria-modal="true"
        aria-label="Zoya Voice Call"
      >
        {/* Top Call Header */}
        <div className="w-full max-w-md flex items-center justify-between">
          <button
            type="button"
            onClick={() => setIsZoyaCallMode(false)}
            className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-white/5 border border-white/10 text-xs text-white/80 hover:text-white flex items-center gap-1.5 cursor-pointer"
          >
            <Grid className="w-4 h-4" />
            <span>Dialpad</span>
          </button>
          <span className="text-xs font-mono text-white/60 tracking-wider">
            Zoya Live Voice
          </span>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
            aria-label="Close Calls"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Caller Identity & Live Call Timer */}
        <div className="flex flex-col items-center text-center my-auto">
          <div className="relative mb-6">
            <div
              className={`w-32 h-32 rounded-full bg-gradient-to-tr from-pink-500 via-purple-600 to-indigo-600 flex items-center justify-center shadow-[0_0_50px_rgba(236,72,153,0.4)] ${
                sessionState === 'speaking' ? 'scale-105' : ''
              } transition-transform duration-200`}
            >
              <Radio className="w-12 h-12 text-white" />
            </div>
            {(sessionState === 'connecting' || sessionState === 'speaking') && (
              <span className="absolute -inset-2 rounded-full border-2 border-pink-400/50 animate-ping pointer-events-none" />
            )}
          </div>

          <h2 className="text-2xl font-bold tracking-tight text-white">Zoya AI</h2>
          <p className="mt-2 text-base font-mono tabular-nums text-emerald-400">
            {sessionState === 'connecting' && 'Ringing Zoya...'}
            {sessionState === 'listening' && `Connected · ${formatDuration(callSeconds)}`}
            {sessionState === 'speaking' && `Speaking · ${formatDuration(callSeconds)}`}
            {sessionState === 'disconnected' && 'Call Ended'}
          </p>
          <p className="mt-2 text-xs text-white/60 max-w-xs">
            તમે ફોન પર વાત કરતા હોય તેમ સીધું બોલી શકો છો — કહેશો “Mummy ko call lagao” તો Zoya ફોન ડાયલર ખોલી દેશે.
          </p>
        </div>

        {/* Bottom Phone Call Controls */}
        <div className="w-full max-w-sm flex items-center justify-center gap-6">
          <button
            type="button"
            onClick={onToggleMute}
            className={`min-h-[56px] min-w-[56px] px-5 rounded-full border flex flex-col items-center justify-center gap-1 transition-all cursor-pointer ${
              isMuted
                ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                : 'bg-white/10 border-white/15 text-white hover:bg-white/15'
            }`}
          >
            {isMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            <span className="text-[11px] font-medium whitespace-nowrap">
              {isMuted ? 'Unmute' : 'Mute'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleEndZoyaCall}
            className="min-h-[64px] min-w-[64px] px-7 rounded-full bg-rose-600 hover:bg-rose-500 text-white shadow-xl shadow-rose-600/30 flex items-center justify-center gap-2 font-semibold transition-all active:scale-95 cursor-pointer"
          >
            <PhoneOff className="w-6 h-6" />
            <span>End Call</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Calls & Dialer"
    >
      <div className="w-full max-w-lg max-h-[92vh] bg-[#0a0f25] border border-[#1e2752] rounded-t-3xl sm:rounded-3xl text-white flex flex-col overflow-hidden shadow-2xl">
        {/* Top Modal Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#182146] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center text-emerald-400">
              <PhoneCall className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Calls &amp; Speed Dial</h2>
              <p className="text-[11px] text-emerald-300/85">
                Free for All Users · ફોન કોલ અને Zoya Live Call
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-white/70 hover:text-white cursor-pointer"
            aria-label="Close Calls"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Voice-Triggered Outgoing Call Banner */}
        {voiceCallTrigger && (
          <div className="mx-4 mt-3 p-3.5 rounded-2xl bg-[#11193b] border border-emerald-400/40 flex flex-col gap-2.5 shrink-0">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-emerald-300">
                  {voiceCallTrigger.found
                    ? `Zoya Dialing: ${voiceCallTrigger.resolvedName}`
                    : `Contact "${voiceCallTrigger.target}" સેવ નથી`}
                </p>
                <p className="text-sm font-mono tabular-nums text-white mt-0.5">
                  {voiceCallTrigger.found
                    ? voiceCallTrigger.phoneNumber
                    : 'નીચે ફોર્મમાં નંબર સેવ કરો અથવા ડાયલપેડમાં નંબર લખો'}
                </p>
              </div>
              <button
                type="button"
                onClick={onClearVoiceCallTrigger}
                className="min-h-[36px] min-w-[36px] rounded-lg bg-white/5 text-white/60 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="Dismiss call prompt"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {voiceCallTrigger.found && buildTelHref(voiceCallTrigger.phoneNumber) && (
              <a
                href={buildTelHref(voiceCallTrigger.phoneNumber) || undefined}
                onClick={() =>
                  handleLogPhoneDial(
                    voiceCallTrigger.resolvedName,
                    voiceCallTrigger.phoneNumber
                  )
                }
                className="w-full min-h-[44px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors"
              >
                <Phone className="w-4 h-4" />
                <span>Open Phone Dialer ({voiceCallTrigger.phoneNumber})</span>
              </a>
            )}
          </div>
        )}

        {/* Zoya Voice Call & Incoming Call Test Bar */}
        <div className="px-4 pt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
          <button
            type="button"
            onClick={handleStartZoyaCall}
            className="min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-pink-600/25 via-purple-600/25 to-indigo-600/25 border border-pink-400/35 hover:border-pink-400/60 flex items-center justify-between transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-pink-500/20 border border-pink-400/40 flex items-center justify-center text-pink-300 shrink-0">
                <Radio className="w-4 h-4" />
              </div>
              <div className="text-left min-w-0">
                <p className="text-xs font-bold text-white truncate">Voice Call Zoya</p>
                <p className="text-[10px] text-white/65 truncate">
                  {sessionState === 'disconnected' ? 'Live Voice Call' : 'Call Active'}
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-pink-300 whitespace-nowrap ml-2">
              {sessionState === 'disconnected' ? 'Call' : 'Open'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              const first = contacts[0];
              onClose();
              onSimulateIncomingCall(
                first ? first.name : 'Mummy',
                first ? first.phone : '+919876543210'
              );
            }}
            className="min-h-[48px] px-3.5 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-400/35 hover:border-emerald-400/60 flex items-center justify-between transition-all cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                <PhoneIncoming className="w-4 h-4" />
              </div>
              <div className="text-left min-w-0">
                <p className="text-xs font-bold text-white truncate">Incoming Ring Test</p>
                <p className="text-[10px] text-white/65 truncate">
                  બોલીને Answer / Cut કરો
                </p>
              </div>
            </div>
            <span className="text-[11px] font-bold text-emerald-300 whitespace-nowrap ml-2">
              Ring
            </span>
          </button>
        </div>

        {/* Interactive Segmented Tabs */}
        <div className="px-4 pt-3 shrink-0">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#070a19] border border-[#182146]">
            <button
              type="button"
              onClick={() => setActiveSubTab('dialpad')}
              className={`min-h-[44px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeSubTab === 'dialpad'
                  ? 'bg-[#1a2248] text-white shadow-sm'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <Grid className="w-4 h-4" />
              <span>Dialpad</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('contacts')}
              className={`min-h-[44px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeSubTab === 'contacts'
                  ? 'bg-[#1a2248] text-white shadow-sm'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Contacts ({contacts.length})</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveSubTab('recents')}
              className={`min-h-[44px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                activeSubTab === 'recents'
                  ? 'bg-[#1a2248] text-white shadow-sm'
                  : 'text-white/60 hover:text-white'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Recents</span>
            </button>
          </div>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200 shrink-0">
            {errorMsg}
          </div>
        )}
        {successMsg && (
          <div className="mx-4 mt-3 px-3.5 py-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200 flex items-center gap-2 shrink-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Scrollable Tab Content */}
        <div className="flex-1 overflow-y-auto px-4 py-4">
          {activeSubTab === 'dialpad' && (
            <div className="flex flex-col items-center">
              {/* Number Display */}
              <div className="w-full bg-[#070a19] border border-[#182146] rounded-2xl px-4 py-3 mb-3 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleDigitPress('+')}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 text-base font-bold text-emerald-300 flex items-center justify-center cursor-pointer"
                  title="Add + Country Code"
                >
                  +
                </button>
                <input
                  type="tel"
                  value={dialInput}
                  onChange={(e) =>
                    setDialInput(e.target.value.replace(/[^\d+*#\s-]/g, '').slice(0, 18))
                  }
                  placeholder="નંબર લખો (દા.ત. +9198...)"
                  aria-label="Phone number"
                  className="flex-1 bg-transparent text-center text-xl font-mono tabular-nums font-bold text-white placeholder-white/35 focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={handleBackspace}
                  disabled={!dialInput}
                  className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white disabled:opacity-30 flex items-center justify-center cursor-pointer"
                  aria-label="Backspace"
                >
                  <Delete className="w-5 h-5" />
                </button>
              </div>

              {matchingContactForInput && (
                <p className="text-xs text-emerald-300 mb-2">
                  Saved Contact: {matchingContactForInput.name} ({matchingContactForInput.label})
                </p>
              )}

              {/* 3x4 Tactile Dialpad */}
              <div className="w-full max-w-xs grid grid-cols-3 gap-2.5 mb-4">
                {DIALPAD_KEYS.map((k) => (
                  <button
                    key={k.digit}
                    type="button"
                    onClick={() => handleDigitPress(k.digit)}
                    className="h-14 rounded-2xl bg-[#111738] hover:bg-[#192252] active:scale-95 border border-[#1e2752] flex flex-col items-center justify-center transition-all cursor-pointer"
                  >
                    <span className="text-lg font-mono tabular-nums font-bold text-white leading-none">
                      {k.digit}
                    </span>
                    {k.sub && (
                      <span className="text-[10px] text-white/45 tracking-widest mt-0.5 leading-none">
                        {k.sub}
                      </span>
                    )}
                  </button>
                ))}
              </div>

              {/* Primary Phone Call CTA */}
              <div className="w-full max-w-xs flex items-center gap-2.5">
                {dialTelHref ? (
                  <a
                    href={dialTelHref}
                    onClick={() =>
                      handleLogPhoneDial(
                        matchingContactForInput?.name || dialInput,
                        dialInput
                      )
                    }
                    className="flex-1 min-h-[50px] rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/25 transition-colors"
                  >
                    <Phone className="w-4 h-4" />
                    <span>Call {matchingContactForInput?.name || dialInput}</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="flex-1 min-h-[50px] rounded-2xl bg-emerald-600/25 text-white/45 font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed"
                  >
                    <Phone className="w-4 h-4" />
                    <span>નંબર નાખો (ઓછામાં ઓછા 3 અંક)</span>
                  </button>
                )}

                {dialTelHref && !matchingContactForInput && (
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSubTab('contacts');
                      setIsAddingContact(true);
                      setEditingId(null);
                      setContactName('');
                      setContactPhone(dialInput);
                    }}
                    className="min-h-[50px] min-w-[50px] px-3 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-white flex items-center justify-center cursor-pointer"
                    title="Save to Contacts"
                    aria-label="Save number to contacts"
                  >
                    <UserPlus className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {activeSubTab === 'contacts' && (
            <div className="space-y-3">
              {/* Phone Contacts Permission & vCard Import */}
              <div className="p-3.5 rounded-2xl bg-[#0f1636] border border-emerald-500/30 space-y-2.5">
                <div>
                  <h3 className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4" />
                    <span>Phone Contacts Permission &amp; Import</span>
                  </h3>
                  <p className="text-[11px] text-white/65 mt-0.5 leading-relaxed">
                    ફોનના કોન્ટેક્ટ્સ પરવાનગી આપીને સિંક કરો — પછી Zoya ને ફક્ત નામ બોલશો (દા.ત. “Rahul ko call kar”) એટલે સીધો કોલ લાગી જશે. Android Chrome માં ડાયરેક્ટ પરવાનગી માટે નીચે standalone tab ખોલો અથવા .vcf અપલોડ કરો.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={handleSyncPhoneContacts}
                    disabled={importingContacts}
                    className="min-h-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    {importingContacts ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Smartphone className="w-4 h-4" />
                    )}
                    <span>Allow Phone Contacts</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => vcfInputRef.current?.click()}
                    disabled={importingContacts}
                    className="min-h-[44px] px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Import .vcf File</span>
                  </button>
                </div>
                {typeof window !== 'undefined' && window.self !== window.top && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full min-h-[40px] px-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-emerald-300 text-[11px] font-semibold flex items-center justify-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Standalone Chrome Tab (for Contacts Picker)</span>
                  </a>
                )}
                <input
                  ref={vcfInputRef}
                  type="file"
                  accept=".vcf,.vcard,text/vcard"
                  onChange={handleVcfFileSelected}
                  className="hidden"
                />
              </div>

              {!isAddingContact ? (
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingContact(true);
                    setEditingId(null);
                    setContactName('');
                    setContactPhone('');
                    setContactLabel('Family');
                  }}
                  className="w-full min-h-[48px] rounded-2xl bg-purple-600/20 hover:bg-purple-600/30 border border-purple-400/40 text-purple-200 font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add New Contact (નામ થી કોલ કરવા માટે)</span>
                </button>
              ) : (
                <form
                  onSubmit={handleSaveContact}
                  className="p-4 rounded-2xl bg-[#0f142e] border border-[#243066] space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold text-white">
                      {editingId ? 'Edit Contact' : 'New Contact Save Karein'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setIsAddingContact(false);
                        setEditingId(null);
                      }}
                      className="text-xs text-white/60 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>

                  <div>
                    <label className="block text-xs text-white/70 mb-1">
                      Name (દા.ત. Mummy, Papa, Rahul)
                    </label>
                    <input
                      type="text"
                      value={contactName}
                      onChange={(e) => setContactName(e.target.value)}
                      required
                      maxLength={60}
                      placeholder="Mummy"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#070a19] border border-[#1e2752] text-sm text-white focus:outline-none focus:border-purple-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-white/70 mb-1">
                      Phone Number
                    </label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      required
                      maxLength={18}
                      placeholder="+919876543210"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[#070a19] border border-[#1e2752] text-sm font-mono tabular-nums text-white focus:outline-none focus:border-purple-400"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-white/70 mb-1">Relation / Group</label>
                    <div className="flex flex-wrap gap-1.5">
                      {QUICK_LABELS.map((lbl) => (
                        <button
                          key={lbl}
                          type="button"
                          onClick={() => setContactLabel(lbl)}
                          className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                            contactLabel === lbl
                              ? 'bg-purple-600 text-white'
                              : 'bg-white/5 text-white/70 hover:text-white'
                          }`}
                        >
                          {lbl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                  >
                    {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                    <span>{editingId ? 'Update Contact' : 'Save Contact'}</span>
                  </button>
                </form>
              )}

              {loading ? (
                <div className="py-8 flex items-center justify-center text-white/60 text-xs gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading contacts...</span>
                </div>
              ) : contacts.length === 0 ? (
                <div className="py-6 text-center text-xs text-white/60 bg-[#0f142e]/60 rounded-2xl border border-[#182146] px-4">
                  હજુ કોઈ કોન્ટેક્ટ સેવ નથી. ઉપર “Allow Phone Contacts” દબાવો અથવા “Mummy”, “Papa” જેવા કોન્ટેક્ટ સેવ કરો એટલે Zoya ને બોલીને સીધો કોલ કરી શકશો!
                </div>
              ) : (
                <div className="space-y-2">
                  {contacts.length >= 4 && (
                    <div className="relative">
                      <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="search"
                        value={contactSearch}
                        onChange={(e) => setContactSearch(e.target.value)}
                        placeholder="કોન્ટેક્ટ નામ કે નંબર શોધો..."
                        aria-label="Search contacts"
                        className="w-full min-h-[44px] pl-9 pr-3 rounded-xl bg-[#070a19] border border-[#1e2752] text-xs text-white placeholder-white/45 focus:outline-none focus:border-purple-400"
                      />
                    </div>
                  )}
                  {contacts
                    .filter((c) => {
                      const q = contactSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        c.name.toLowerCase().includes(q) ||
                        c.phone.toLowerCase().includes(q) ||
                        (c.label && c.label.toLowerCase().includes(q))
                      );
                    })
                    .map((c) => {
                    const href = buildTelHref(c.phone);
                    return (
                      <div
                        key={c.id}
                        className="p-3 rounded-2xl bg-[#0f142e] border border-[#1e2752] flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 text-sm font-bold text-white truncate">
                            <span>{c.name}</span>
                            <span className="text-xs font-normal text-white/50">· {c.label}</span>
                          </div>
                          <p className="text-xs font-mono tabular-nums text-white/70 mt-0.5">
                            {c.phone}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setIsAddingContact(true);
                              setEditingId(c.id);
                              setContactName(c.name);
                              setContactPhone(c.phone);
                              setContactLabel(c.label || 'Family');
                            }}
                            className="min-h-[44px] min-w-[44px] rounded-xl bg-white/5 hover:bg-white/10 text-white/70 hover:text-white flex items-center justify-center cursor-pointer"
                            aria-label={`Edit ${c.name}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteContact(c.id)}
                            className="min-h-[44px] min-w-[44px] rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 flex items-center justify-center cursor-pointer"
                            aria-label={`Delete ${c.name}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                          {href && (
                            <a
                              href={href}
                              onClick={() => handleLogPhoneDial(c.name, c.phone)}
                              className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white flex items-center justify-center gap-1.5 text-xs font-semibold"
                              aria-label={`Call ${c.name}`}
                            >
                              <Phone className="w-4 h-4" />
                              <span className="hidden sm:inline">Call</span>
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quick Emergency Dial */}
              <div className="pt-2 border-t border-[#182146]">
                <p className="text-[11px] text-white/55 mb-2 flex items-center gap-1.5">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                  <span>Quick Emergency Helplines (India)</span>
                </p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="tel:112"
                    onClick={() => handleLogPhoneDial('National Emergency (112)', '112')}
                    className="min-h-[44px] px-3 rounded-xl bg-rose-500/15 border border-rose-500/35 hover:bg-rose-500/25 flex items-center justify-between text-xs font-semibold text-rose-200"
                  >
                    <span>Police / Help</span>
                    <span className="font-mono tabular-nums">112</span>
                  </a>
                  <a
                    href="tel:108"
                    onClick={() => handleLogPhoneDial('Ambulance (108)', '108')}
                    className="min-h-[44px] px-3 rounded-xl bg-amber-500/15 border border-amber-500/35 hover:bg-amber-500/25 flex items-center justify-between text-xs font-semibold text-amber-200"
                  >
                    <span>Ambulance</span>
                    <span className="font-mono tabular-nums">108</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {activeSubTab === 'recents' && (
            <div className="space-y-2">
              {loading ? (
                <div className="py-8 flex items-center justify-center text-white/60 text-xs gap-2">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Loading call logs...</span>
                </div>
              ) : callLogs.length === 0 ? (
                <div className="py-8 text-center text-xs text-white/60 bg-[#0f142e]/60 rounded-2xl border border-[#182146] px-4">
                  હજુ સુધી કોઈ કોલ હિસ્ટ્રી નથી. Dialpad, Contacts, અથવા Zoya Voice થી કોલ કરશો એટલે અહીં દેખાશે.
                </div>
              ) : (
                callLogs.map((log) => {
                  const href =
                    log.type === 'phone' ? buildTelHref(log.phoneNumber) : null;
                  return (
                    <div
                      key={log.id}
                      className="p-3 rounded-2xl bg-[#0f142e] border border-[#1e2752] flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">
                          {log.targetName}
                        </p>
                        <div className="flex items-center gap-2 text-[11px] text-white/60 mt-0.5 flex-wrap">
                          <span className="font-mono tabular-nums">{log.phoneNumber}</span>
                          <span>·</span>
                          <span
                            className={
                              log.status === 'rejected'
                                ? 'text-rose-300'
                                : log.status === 'answered'
                                ? 'text-emerald-300'
                                : 'text-white/60'
                            }
                          >
                            {log.status === 'rejected'
                              ? 'Rejected'
                              : log.status === 'answered'
                              ? 'Answered'
                              : log.status === 'completed'
                              ? 'Completed'
                              : 'Dialed'}
                          </span>
                          {typeof log.durationSec === 'number' && (
                            <>
                              <span>·</span>
                              <span className="font-mono tabular-nums">
                                {formatDuration(log.durationSec)}
                              </span>
                            </>
                          )}
                          <span>·</span>
                          <span>{formatCallTime(log.timestamp)}</span>
                        </div>
                      </div>

                      {href ? (
                        <a
                          href={href}
                          onClick={() => handleLogPhoneDial(log.targetName, log.phoneNumber)}
                          className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0"
                          aria-label={`Call ${log.targetName} again`}
                        >
                          <Phone className="w-4 h-4" />
                          <span className="hidden sm:inline">Redial</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={handleStartZoyaCall}
                          className="min-h-[44px] min-w-[44px] px-3 rounded-xl bg-pink-600/20 hover:bg-pink-600/35 border border-pink-500/40 text-pink-300 flex items-center justify-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                          aria-label="Call Zoya again"
                        >
                          <Radio className="w-4 h-4" />
                          <span className="hidden sm:inline">Call</span>
                        </button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
