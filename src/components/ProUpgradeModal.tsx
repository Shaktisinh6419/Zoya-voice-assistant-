import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Lock,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Copy,
  Check,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Crown,
} from 'lucide-react';
import {
  ProStatusResponse,
  UserProfile,
  fetchProStatus,
  submitProUtr,
} from '../lib/firebase';

interface ProUpgradeModalProps {
  isOpen: boolean;
  currentUser: UserProfile;
  lockedFeatureLabel?: string | null;
  onClose: () => void;
  onProStatusUpdated: (status: ProStatusResponse) => void;
}

const PRO_BENEFITS = [
  'Kore & Zephyr સિક્રેટ હિન્દી વોઇસ પર્સોના (Pro Voices)',
  'Cyber Cyan, Ultraviolet, Matrix & Solar Gold ઓરા થીમ્સ',
  'High (60 FPS) Ultra-Smooth Hologram એનિમેશન',
  'Sassy Roast & Full Explore ટૂલ્સ હંમેશા માટે (Lifetime)',
];

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  isOpen,
  currentUser,
  lockedFeatureLabel,
  onClose,
  onProStatusUpdated,
}) => {
  const [statusLoading, setStatusLoading] = useState(false);
  const [proStatus, setProStatus] = useState<ProStatusResponse | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [utrInput, setUtrInput] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(300);

  const loadStatus = async () => {
    setStatusLoading(true);
    setErrorMsg(null);
    const data = await fetchProStatus();
    if (data) {
      setProStatus(data);
      onProStatusUpdated(data);
    } else {
      setErrorMsg('પેમેન્ટ સ્ટેટસ લોડ થઈ શક્યું નથી. કૃપા કરીને ફરી પ્રયાસ કરો.');
    }
    setStatusLoading(false);
  };

  useEffect(() => {
    if (!isOpen) return;
    setSuccessMsg(null);
    setErrorMsg(null);
    setSecondsLeft(300);
    loadStatus();
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen || !proStatus?.merchantUpiConfigured || !proStatus.merchantUpiId) {
      setQrDataUrl('');
      return;
    }
    if (proStatus.isPro || proStatus.latestPayment?.status === 'Pending') {
      return;
    }

    const upiUri = `upi://pay?pa=${encodeURIComponent(
      proStatus.merchantUpiId
    )}&pn=${encodeURIComponent(
      proStatus.merchantName || 'Zoya AI Assistant'
    )}&am=499.00&cu=INR&tn=${encodeURIComponent(
      `Zoya Lifetime Pro ${currentUser.email}`
    )}`;

    QRCode.toDataURL(upiUri, {
      width: 220,
      margin: 2,
      color: { dark: '#090d1e', light: '#ffffff' },
    })
      .then((url) => setQrDataUrl(url))
      .catch(() => setQrDataUrl(''));
  }, [
    isOpen,
    proStatus?.merchantUpiConfigured,
    proStatus?.merchantUpiId,
    proStatus?.merchantName,
    proStatus?.isPro,
    proStatus?.latestPayment?.status,
    currentUser.email,
  ]);

  useEffect(() => {
    if (!isOpen || !proStatus?.merchantUpiConfigured || proStatus.isPro) return;
    if (proStatus.latestPayment?.status === 'Pending') return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen, proStatus?.merchantUpiConfigured, proStatus?.isPro, proStatus?.latestPayment?.status]);

  if (!isOpen) return null;

  const merchantUpiId = proStatus?.merchantUpiId || '';
  const merchantName = proStatus?.merchantName || 'Zoya AI Assistant';
  const upiDeepLink = merchantUpiId
    ? `upi://pay?pa=${encodeURIComponent(merchantUpiId)}&pn=${encodeURIComponent(
        merchantName
      )}&am=499.00&cu=INR&tn=${encodeURIComponent(`Zoya Pro ${currentUser.email}`)}`
    : '';

  const latestTxn = proStatus?.latestPayment;
  const isPending = latestTxn?.status === 'Pending';
  const isRejected = latestTxn?.status === 'Rejected';
  const isAlreadyPro = Boolean(proStatus?.isPro);

  const handleCopyUpi = async () => {
    if (!merchantUpiId) return;
    try {
      await navigator.clipboard.writeText(merchantUpiId);
      setCopiedUpi(true);
      setTimeout(() => setCopiedUpi(false), 2000);
    } catch {}
  };

  const handleSubmitUtr = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = utrInput.trim().toUpperCase();
    if (!/^[A-Z0-9]{10,22}$/.test(cleaned)) {
      setErrorMsg('કૃપા કરીને સાચો 12-અંકનો UPI UTR નંબર દાખલ કરો (10 થી 22 અક્ષર/અંક).');
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await submitProUtr(cleaned);
      setUtrInput('');
      setSuccessMsg(
        'તમારો UTR નંબર સબમિટ થઈ ગયો છે! Admin તપાસીને Approve કરશે એટલે તરત Pro ફીચર્સ અનલૉક થઈ જશે.'
      );
      await loadStatus();
    } catch (err: any) {
      setErrorMsg(err?.message || 'UTR સબમિટ થઈ શક્યો નથી.');
    } finally {
      setSubmitting(false);
    }
  };

  const mins = Math.floor(secondsLeft / 60);
  const secs = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/85 backdrop-blur-md animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pro-checkout-title"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-[#0a1026] border border-amber-400/35 p-5 sm:p-6 shadow-2xl space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div>
              <h2 id="pro-checkout-title" className="text-base font-bold text-white">
                Zoya Lifetime Pro — ₹499
              </h2>
              <p className="text-xs text-white/60">
                One-time payment · Admin UTR verification
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Pro Checkout"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-white/60 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Context Lock Notice */}
        {lockedFeatureLabel && !isAlreadyPro && (
          <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-center gap-2.5 text-xs text-amber-200">
            <Lock className="w-4 h-4 text-amber-300 shrink-0" />
            <span>
              <strong className="text-white">{lockedFeatureLabel}</strong> આ Pro ફીચર છે — ₹499 Lifetime મેમ્બરશિપથી અનલૉક કરો.
            </span>
          </div>
        )}

        {/* Benefits Summary */}
        <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-300">
              ₹499 માં Lifetime શું મળશે?
            </span>
            <span className="text-sm font-bold text-white tabular-nums">₹499 Only</span>
          </div>
          <ul className="space-y-1.5 text-xs text-white/80">
            {PRO_BENEFITS.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0 mt-0.5" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {statusLoading && !proStatus ? (
          <div className="py-8 flex flex-col items-center justify-center text-xs text-white/60 gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-amber-300" />
            <span>પેમેન્ટ અને Pro સ્ટેટસ ચકાસી રહ્યા છીએ...</span>
          </div>
        ) : isAlreadyPro ? (
          /* STATE 1: PRO UNLOCKED */
          <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <h3 className="text-sm font-bold text-white">Pro Membership Unlocked!</h3>
            <p className="text-xs text-emerald-200/90">
              {proStatus?.isAllowlistedPro
                ? `તમારું એકાઉન્ટ (${currentUser.email}) Special Admin Allowlist થી Lifetime Pro છે.`
                : 'તમારું ₹499 Lifetime Pro એકાઉન્ટ એક્ટિવ થઈ ગયું છે! હવે બધા Pro ફીચર્સ વાપરી શકો છો.'}
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-2 w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-black font-bold text-xs transition-colors cursor-pointer"
            >
              Pro ફીચર્સ વાપરો
            </button>
          </div>
        ) : isPending && latestTxn ? (
          /* STATE 2: PENDING ADMIN APPROVAL */
          <div className="space-y-3">
            <div className="p-4 rounded-2xl bg-amber-500/15 border border-amber-400/40 space-y-2.5">
              <div className="flex items-center gap-2 text-amber-300">
                <Clock className="w-5 h-5 shrink-0" />
                <h3 className="text-sm font-bold text-white">Admin મંજૂરી બાકી છે (Pending Approval)</h3>
              </div>
              <p className="text-xs text-white/80 leading-relaxed">
                તમારો UTR નંબર સબમિટ થઈ ગયો છે. Admin પોતાના બેંક ખાતામાં ₹499 ની રકમ ચકાસીને Approve કરશે એટલે તરત Pro ફીચર્સ અનલૉક થઈ જશે.
              </p>
              <div className="p-3 rounded-xl bg-black/40 border border-white/10 text-xs space-y-1 font-mono tabular-nums">
                <div className="flex justify-between">
                  <span className="text-white/50">Order ID:</span>
                  <span className="text-white font-semibold">{latestTxn.id}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">UTR Number:</span>
                  <span className="text-amber-300 font-bold">{latestTxn.utr}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/50">Amount:</span>
                  <span className="text-emerald-300 font-bold">₹{latestTxn.amount}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={loadStatus}
              disabled={statusLoading}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${statusLoading ? 'animate-spin' : ''}`} />
              <span>Admin મંજૂરી ચેક કરો (Refresh Status)</span>
            </button>
          </div>
        ) : (
          /* STATE 3: UPI QR + UTR FORM (YouPI-PG Manual UPI Flow) */
          <div className="space-y-4">
            {isRejected && latestTxn && (
              <div className="p-3 rounded-2xl bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200 space-y-1">
                <div className="font-bold text-rose-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>અગાઉની વિનંતી નામંજૂર (Rejected) થઈ હતી</span>
                </div>
                <p>કારણ: {latestTxn.rejectionReason || 'UTR મેચ થયો નથી'}</p>
                <p className="text-white/60">કૃપા કરીને સાચો UTR નંબર ફરીથી દાખલ કરો અથવા પેમેન્ટ કરો.</p>
              </div>
            )}

            {!proStatus?.merchantUpiConfigured ? (
              <div className="p-4 rounded-2xl bg-rose-950/50 border border-rose-500/40 text-xs text-rose-200 space-y-2">
                <div className="flex items-center gap-2 font-bold text-rose-300">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>Merchant UPI ID સેટ કરેલ નથી</span>
                </div>
                <p className="leading-relaxed">
                  ₹499 નું પેમેન્ટ સીધું તમારા બેંક ખાતામાં આવે તે માટે AI Studio ના <strong>Settings → Secrets</strong> માં{' '}
                  <code className="px-1 py-0.5 rounded bg-black/50 text-amber-300">MERCHANT_UPI_ID</code> અને{' '}
                  <code className="px-1 py-0.5 rounded bg-black/50 text-amber-300">MERCHANT_NAME</code> ઉમેરો.
                </p>
              </div>
            ) : (
              <>
                {/* Step 1: Scan QR or Tap UPI App */}
                <div className="p-4 rounded-2xl bg-[#0e1738] border border-blue-500/30 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">1. ₹499 UPI થી પેમેન્ટ કરો</span>
                    <span className="font-mono tabular-nums text-amber-300">
                      {mins}:{secs}
                    </span>
                  </div>

                  {qrDataUrl && (
                    <div className="flex flex-col items-center justify-center bg-white rounded-2xl p-3 w-fit mx-auto shadow-lg">
                      <img
                        src={qrDataUrl}
                        alt="UPI QR Code for ₹499 Zoya Lifetime Pro"
                        className="w-44 h-44 object-contain"
                      />
                      <span className="text-[11px] font-bold text-slate-900 mt-1 tabular-nums">
                        Scan &amp; Pay ₹499.00
                      </span>
                    </div>
                  )}

                  {/* UPI ID Copy Row */}
                  <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs">
                    <div className="min-w-0">
                      <span className="text-[10px] text-white/50 block">Payee UPI ID</span>
                      <span className="font-mono text-white font-semibold truncate block">
                        {merchantUpiId}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleCopyUpi}
                      className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedUpi ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                  </div>

                  {/* Direct UPI App Launch Links */}
                  <div className="grid grid-cols-2 gap-2">
                    <a
                      href={upiDeepLink}
                      className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>GPay / PhonePe</span>
                    </a>
                    <a
                      href={upiDeepLink}
                      className="py-2.5 px-3 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Smartphone className="w-3.5 h-3.5" />
                      <span>Paytm / BHIM</span>
                    </a>
                  </div>
                </div>

                {/* Step 2: Enter UTR Number */}
                <form onSubmit={handleSubmitUtr} className="space-y-2.5">
                  <div>
                    <label
                      htmlFor="zoya-utr-input"
                      className="block text-xs font-bold text-white mb-1"
                    >
                      2. પેમેન્ટ કર્યા પછી 12-અંકનો UTR / Ref નંબર નાખો
                    </label>
                    <input
                      id="zoya-utr-input"
                      type="text"
                      value={utrInput}
                      onChange={(e) => {
                        setUtrInput(e.target.value.toUpperCase());
                        setErrorMsg(null);
                      }}
                      placeholder="દા.ત. 412345678901"
                      maxLength={22}
                      required
                      className="w-full px-3.5 py-3 rounded-xl bg-[#070b1c] border border-white/20 text-sm font-mono tabular-nums text-white placeholder-white/40 focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  {errorMsg && (
                    <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-500/40 text-xs text-rose-200">
                      {errorMsg}
                    </div>
                  )}

                  {successMsg && (
                    <div className="p-2.5 rounded-xl bg-emerald-950/70 border border-emerald-500/40 text-xs text-emerald-200">
                      {successMsg}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 hover:opacity-95 text-black font-bold text-xs shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                  >
                    <ShieldCheck className="w-4 h-4" />
                    <span>
                      {submitting
                        ? 'UTR સબમિટ થઈ રહ્યો છે...'
                        : 'UTR સબમિટ કરો & Admin મંજૂરી માટે મોકલો'}
                    </span>
                  </button>
                </form>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
