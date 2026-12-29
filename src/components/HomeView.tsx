import { useState, useRef } from 'react';
import {
  ArrowRight,
  BookOpen,
  FileSearch,
  Landmark,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BRAND_IMAGES } from '../config/appConfig';
import { formatInr, type LedgerMetrics } from '../lib/financialMath';
import type { UiCopy } from '../lib/i18n';
import { maskSensitiveText } from '../lib/piiMasker';
import { speakText, startVoiceCapture, stopSpeaking } from '../lib/speech';
import type { AppTab, LanguageCode, ScanSummary } from '../types/app';
import { PrivacyShieldBar } from './PrivacyShieldBar';

interface HomeViewProps {
  userName: string;
  language: LanguageCode;
  copy: UiCopy;
  ledgerMetrics: LedgerMetrics;
  scans: ScanSummary[];
  savedSchemesCount: number;
  onNavigate: (tab: AppTab, prefill?: string) => void;
}

export function HomeView({
  userName,
  language,
  copy,
  ledgerMetrics,
  scans,
  savedSchemesCount,
  onNavigate,
}: HomeViewProps) {
  const [commandText, setCommandText] = useState('');
  const [listening, setListening] = useState(false);
  const [routing, setRouting] = useState(false);
  const [voiceReply, setVoiceReply] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const stopCaptureRef = useRef<(() => void) | null>(null);

  const firstName = userName.split(' ')[0] || 'Friend';
  const highRiskCount = scans.filter((s) => s.verdict === 'red').length;

  const routeCommand = async (raw: string) => {
    const clean = raw.trim();
    if (!clean || routing) return;
    setVoiceError(null);
    setRouting(true);
    try {
      const masked = maskSensitiveText(clean);
      const res = await fetch('/api/voice/route', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transcript: masked.maskedText, language }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || copy.errorNetwork);
      }
      setVoiceReply(data.spokenReply);
      setSpeaking(true);
      speakText(data.spokenReply, language, () => setSpeaking(false));

      if (!data.isRefusal && data.targetTab && data.targetTab !== 'home') {
        setTimeout(() => {
          onNavigate(data.targetTab as AppTab, data.prefillText || masked.maskedText);
        }, 700);
      }
    } catch (err) {
      setVoiceError(err instanceof Error ? err.message : copy.errorNetwork);
    } finally {
      setRouting(false);
    }
  };

  const handleToggleMic = () => {
    if (listening) {
      stopCaptureRef.current?.();
      setListening(false);
      return;
    }
    setVoiceError(null);
    setVoiceReply(null);
    setListening(true);
    stopCaptureRef.current = startVoiceCapture(language, {
      onResult: (transcript) => {
        setCommandText(transcript);
        setListening(false);
        void routeCommand(transcript);
      },
      onError: (reason) => {
        setListening(false);
        setVoiceError(reason === 'denied' ? copy.errorMicDenied : copy.errorNetwork);
      },
      onEnd: () => setListening(false),
    });
  };

  const handleToggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (voiceReply) {
      setSpeaking(true);
      speakText(voiceReply, language, () => setSpeaking(false));
    }
  };

  const modules = [
    {
      tab: 'loan' as AppTab,
      icon: FileSearch,
      title: copy.nav.loan,
      subtitle: 'Decode loan letters, hidden fees & real APR',
      cta: 'Check a loan',
    },
    {
      tab: 'scam' as AppTab,
      icon: ShieldAlert,
      title: copy.nav.scam,
      subtitle: 'Verify suspicious SMS, calls & WhatsApp threats',
      cta: 'Scan message',
    },
    {
      tab: 'ledger' as AppTab,
      icon: BookOpen,
      title: copy.nav.ledger,
      subtitle: 'Speak daily milk, shop & SHG cash entries',
      cta: 'Record entry',
    },
    {
      tab: 'schemes' as AppTab,
      icon: Landmark,
      title: copy.nav.schemes,
      subtitle: 'Match PM-KISAN, Mudra, SVANidhi & CSC checklists',
      cta: 'Find schemes',
    },
  ];

  return (
    <div className="space-y-6">
      <PrivacyShieldBar label={copy.privacyBadge} compact />

      {/* Split Editorial Hero with Central Tap-to-Speak Bar */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-col justify-between gap-6">
          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              {copy.greetingPrefix}, {firstName}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              {copy.voiceHint}
            </p>
          </div>

          <div className="space-y-3">
            {/* Large Primary Voice Trigger */}
            <button
              type="button"
              onClick={handleToggleMic}
              disabled={routing}
              className={`w-full min-h-[60px] px-5 py-3.5 rounded-2xl font-semibold text-base flex items-center justify-center gap-3 transition-colors cursor-pointer ${
                listening
                  ? 'bg-red-700 text-white hover:bg-red-800'
                  : 'bg-emerald-700 text-white hover:bg-emerald-800'
              } disabled:opacity-60`}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              <span>
                {routing ? 'Routing your request…' : listening ? copy.listening : copy.tapToSpeak}
              </span>
            </button>

            {/* Quick text command fallback */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void routeCommand(commandText);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={commandText}
                onChange={(e) => setCommandText(e.target.value)}
                placeholder="Or type: “Check 4% monthly loan” or “Milk sold 450”"
                className="flex-1 min-w-0 min-h-[46px] px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
              />
              <button
                type="submit"
                disabled={routing || !commandText.trim()}
                aria-label="Send command"
                className="min-h-[46px] min-w-[46px] rounded-xl bg-slate-900 text-white flex items-center justify-center hover:bg-slate-800 disabled:opacity-40 transition-colors cursor-pointer shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>

            {voiceError && (
              <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
                {voiceError}
              </p>
            )}

            {voiceReply && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-start justify-between gap-3">
                <p className="text-sm text-emerald-950 leading-relaxed">{voiceReply}</p>
                <button
                  type="button"
                  onClick={handleToggleSpeak}
                  className="min-h-[40px] min-w-[40px] rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-800 shrink-0 cursor-pointer"
                  aria-label={speaking ? copy.stopAudio : copy.listenAnswer}
                >
                  {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Hero Photo Card */}
        <div className="lg:col-span-5 relative rounded-2xl overflow-hidden bg-slate-900 min-h-[220px] lg:h-full">
          <img
            src={BRAND_IMAGES.heroBanner}
            alt="Smiling Indian rural woman shopkeeper using her smartphone beside sunlit fields"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent flex flex-col justify-end p-6 text-white">
            <p className="text-sm font-medium leading-snug">
              Every loan checked, every scam caught, every rupee tracked in your own voice.
            </p>
            <p className="text-xs text-emerald-200 mt-1.5">
              Zero raw ID storage · Free-tier multilingual guidance
            </p>
          </div>
        </div>
      </section>

      {/* Full-width 4-KPI Summary Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('ledger')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-4 hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 font-medium">{copy.monthlyCashFlow}</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1.5">
            ₹{formatInr(ledgerMetrics.netCashFlow)}
          </div>
          <div className="text-xs text-emerald-700 mt-1 tabular-nums">
            ₹{formatInr(ledgerMetrics.totalSavings)} saved
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('scam')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-4 hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 font-medium">{copy.activeAlerts}</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1.5">{scans.length}</div>
          <div className="text-xs text-slate-600 mt-1 tabular-nums">
            {highRiskCount > 0 ? `${highRiskCount} high-risk flagged` : 'No high-risk alerts'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('schemes')}
          className="text-left bg-white border border-slate-200 rounded-2xl p-4 hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <div className="text-xs text-slate-500 font-medium">{copy.savedSchemes}</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1.5">
            {savedSchemesCount}
          </div>
          <div className="text-xs text-emerald-700 mt-1">Ready for CSC check</div>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500 font-medium">{copy.privacyShieldLabel}</div>
          <div className="flex items-center gap-2 mt-2 text-emerald-800 font-semibold text-base">
            <ShieldCheck className="w-5 h-5 shrink-0" />
            <span>Active</span>
          </div>
          <div className="text-xs text-slate-600 mt-1">{copy.shieldProtected}</div>
        </div>
      </section>

      {/* Quick 1-Tap Module Cards */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold text-slate-900">Quick Protection Tools</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {modules.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.tab}
                type="button"
                onClick={() => onNavigate(m.tab)}
                className="text-left bg-white border border-slate-200 rounded-2xl p-5 hover:border-emerald-400 transition-colors flex flex-col justify-between gap-4 cursor-pointer group"
              >
                <div className="space-y-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="font-semibold text-slate-900 text-base">{m.title}</div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{m.subtitle}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700">
                  <span>{m.cta}</span>
                  <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent Anonymized Scans */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Recent Safe Summaries</h2>
          <span className="text-xs text-slate-500">Anonymized only · No raw IDs stored</span>
        </div>

        {scans.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">
            No documents or messages scanned yet. Try a sample in Loan Lens or Scam Guard to see
            instant verified verdicts.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {scans.slice(0, 5).map((scan) => (
              <div key={scan.id} className="py-3 flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">{scan.title}</div>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{scan.summary}</p>
                  <div className="text-[11px] text-slate-500 mt-1">
                    {scan.module === 'loan' ? 'Loan Lens' : 'Scam Guard'}
                    {scan.effectiveApr !== undefined && (
                      <>
                        {' · '}
                        <span className="tabular-nums">{scan.effectiveApr.toFixed(1)}% APR</span>
                      </>
                    )}
                  </div>
                </div>
                <span
                  className={`text-xs font-semibold shrink-0 whitespace-nowrap ${
                    scan.verdict === 'red'
                      ? 'text-red-700'
                      : scan.verdict === 'yellow'
                        ? 'text-amber-700'
                        : 'text-emerald-700'
                  }`}
                >
                  {scan.verdict === 'red'
                    ? 'High Risk'
                    : scan.verdict === 'yellow'
                      ? 'Check'
                      : 'Safe'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      <p className="text-xs text-slate-500 text-center pb-2">{copy.authorityNotice}</p>
    </div>
  );
}
