import { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Mic,
  MicOff,
  RefreshCw,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BRAND_IMAGES } from '../config/appConfig';
import type { UiCopy } from '../lib/i18n';
import { maskSensitiveText, sanitizeImageClientSide } from '../lib/piiMasker';
import { SCAM_SAMPLES } from '../lib/samples';
import { speakText, startVoiceCapture, stopSpeaking } from '../lib/speech';
import type { LanguageCode, MaskingReport, ScamAnalysisResult, ScanSummary } from '../types/app';
import { EscalationCard } from './EscalationCard';
import { PrivacyShieldBar } from './PrivacyShieldBar';
import { StepProgress } from './StepProgress';

interface ScamGuardViewProps {
  language: LanguageCode;
  copy: UiCopy;
  prefillText?: string;
  onClearPrefill?: () => void;
  trustedContactName?: string;
  trustedContactPhone?: string;
  onOpenTrustSettings: () => void;
  onSaveScan: (scan: Omit<ScanSummary, 'id' | 'ownerId'>) => Promise<void>;
}

export function ScamGuardView({
  language,
  copy,
  prefillText,
  onClearPrefill,
  trustedContactName,
  trustedContactPhone,
  onOpenTrustSettings,
  onSaveScan,
}: ScamGuardViewProps) {
  const [messageText, setMessageText] = useState(prefillText || '');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(null);
  const [maskReport, setMaskReport] = useState<MaskingReport | null>(null);
  const [listening, setListening] = useState(false);
  const [stepIndex, setStepIndex] = useState(-1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [result, setResult] = useState<ScamAnalysisResult | null>(null);
  const [speaking, setSpeaking] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const stopCaptureRef = useRef<(() => void) | null>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefillText) {
      setMessageText(prefillText);
      onClearPrefill?.();
    }
  }, [prefillText, onClearPrefill]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const clean = await sanitizeImageClientSide(file, { maskTopStrip: false });
      setImagePreview(clean.dataUrl);
      setImagePayload({ base64: clean.base64, mimeType: clean.mimeType });
    } catch {
      setErrorMsg('Could not open that screenshot. Please upload a JPG or PNG.');
    }
  };

  const handleToggleMic = () => {
    if (listening) {
      stopCaptureRef.current?.();
      setListening(false);
      return;
    }
    setErrorMsg(null);
    setListening(true);
    stopCaptureRef.current = startVoiceCapture(language, {
      onResult: (transcript) => {
        setMessageText(transcript);
        setListening(false);
      },
      onError: (reason) => {
        setListening(false);
        setErrorMsg(reason === 'denied' ? copy.errorMicDenied : copy.errorNetwork);
      },
      onEnd: () => setListening(false),
    });
  };

  const runCheck = async (overrideText?: string) => {
    const raw = (overrideText ?? messageText).trim();
    if (!raw && !imagePayload) {
      setErrorMsg('Paste a message, speak what the caller said, or pick a sample scam below.');
      return;
    }

    setErrorMsg(null);
    setResult(null);
    stopSpeaking();
    setSpeaking(false);

    setStepIndex(0);
    const report = maskSensitiveText(raw);
    setMaskReport(report);

    try {
      setStepIndex(1);
      const res = await fetch('/api/scam/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: report.maskedText,
          imageBase64: overrideText ? undefined : imagePayload?.base64,
          imageMimeType: overrideText ? undefined : imagePayload?.mimeType,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || copy.errorNetwork);
      }

      setStepIndex(2);
      const analysis = data.result as ScamAnalysisResult;
      setResult(analysis);

      await onSaveScan({
        module: 'scam',
        title: analysis.threatTitle || 'Scam Check',
        verdict: analysis.verdict,
        summary: analysis.plainSummary.slice(0, 480),
        sourceCitation: analysis.sourceCitation || 'National Cyber Crime 1930 Advisory',
      });

      setStepIndex(3);
      setTimeout(() => {
        setStepIndex(-1);
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 220);
    } catch (err) {
      setStepIndex(-1);
      setErrorMsg(err instanceof Error ? err.message : copy.errorNetwork);
    }
  };

  const handleToggleAudio = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (result?.spokenSummary) {
      setSpeaking(true);
      speakText(result.spokenSummary, language, () => setSpeaking(false));
    }
  };

  const processing = stepIndex >= 0 && stepIndex < 3;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Awaaz-Rakshak Scam Guard
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Spot OTP traps, fake KYC links, impersonation calls, and loan-app threats calmly.
          </p>
        </div>
        <a
          href="tel:1930"
          className="text-xs font-semibold text-red-700 hover:underline whitespace-nowrap shrink-0"
        >
          Emergency Helpline: 1930
        </a>
      </div>

      <PrivacyShieldBar label={copy.privacyBadge} maskReport={maskReport} />

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600">Try a sample scam in 1 tap:</div>
            <div className="flex flex-wrap gap-2">
              {SCAM_SAMPLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={processing}
                  onClick={() => {
                    setImagePreview(null);
                    setImagePayload(null);
                    setMessageText(s.text);
                    void runCheck(s.text);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-red-50 hover:border-red-200 text-xs font-medium text-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {s.label} · <span className="text-slate-500">{s.badge}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="scam-text" className="text-sm font-medium text-slate-800">
              Suspicious SMS, WhatsApp message, or what a caller said
            </label>
            <textarea
              id="scam-text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              rows={5}
              placeholder="Paste the message or tap the microphone button to describe the phone call…"
              className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white resize-y"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleToggleMic}
                className={`min-h-[44px] px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                  listening
                    ? 'bg-red-700 text-white'
                    : 'bg-white border border-slate-300 text-slate-800 hover:bg-slate-50'
                }`}
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4 text-emerald-700" />}
                <span>{listening ? copy.stopListening : 'Speak Call Details'}</span>
              </button>

              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 text-sm font-medium hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-emerald-700" />
                <span>Screenshot</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => void runCheck()}
              disabled={processing}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <ShieldAlert className="w-4 h-4" />
              <span>{processing ? 'Scanning…' : 'Check for Scam'}</span>
            </button>
          </div>

          {imagePreview && (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 max-h-56 bg-slate-100">
              <img
                src={imagePreview}
                alt="Sanitized screenshot preview"
                className="w-full max-h-56 object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  setImagePreview(null);
                  setImagePayload(null);
                }}
                aria-label="Remove screenshot"
                className="absolute top-2 right-2 min-h-[36px] min-w-[36px] rounded-lg bg-slate-900/80 text-white flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center justify-between gap-3">
              <span className="text-xs text-amber-900">{errorMsg}</span>
              <button
                type="button"
                onClick={() => void runCheck()}
                className="text-xs font-semibold text-amber-900 inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> {copy.retry}
              </button>
            </div>
          )}
        </div>

        <div className="hidden lg:flex lg:col-span-4 flex-col justify-between bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="h-44 overflow-hidden">
            <img
              src={BRAND_IMAGES.scamStill}
              alt="Smartphone beside a brass padlock symbolizing digital safety"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">Golden safety rule</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              No bank, RBI officer, police station, or government scheme will ever ask for your
              OTP, UPI PIN, CVV, or screen-sharing access on a phone call.
            </p>
          </div>
        </div>
      </section>

      {processing && (
        <StepProgress
          steps={[
            '1. Redacting phone, account & OTP digits…',
            '2. Checking urgency, coercion & impersonation…',
            '3. Preparing calm step-by-step safety advice…',
          ]}
          activeIndex={stepIndex}
        />
      )}

      <div ref={resultRef} className="space-y-4">
        {result && (
          <>
            <section
              className={`rounded-2xl border p-6 space-y-5 ${
                result.verdict === 'red'
                  ? 'bg-red-50/80 border-red-200'
                  : result.verdict === 'yellow'
                    ? 'bg-amber-50/80 border-amber-200'
                    : 'bg-emerald-50/80 border-emerald-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      result.verdict === 'red'
                        ? 'bg-red-100 text-red-700'
                        : result.verdict === 'yellow'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {result.verdict === 'red' ? (
                      <ShieldAlert className="w-6 h-6" />
                    ) : result.verdict === 'yellow' ? (
                      <AlertTriangle className="w-6 h-6" />
                    ) : (
                      <CheckCircle2 className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <div
                      className={`text-xs font-bold uppercase tracking-wider ${
                        result.verdict === 'red'
                          ? 'text-red-800'
                          : result.verdict === 'yellow'
                            ? 'text-amber-800'
                            : 'text-emerald-800'
                      }`}
                    >
                      {result.verdict === 'red'
                        ? 'Danger — Likely Scam'
                        : result.verdict === 'yellow'
                          ? 'Caution — Verify First'
                          : 'No Clear Threat Found'}
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-0.5">{result.threatTitle}</h2>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleToggleAudio}
                  className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-900 flex items-center gap-2 hover:bg-slate-50 cursor-pointer"
                >
                  {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-emerald-700" />}
                  <span>{speaking ? copy.stopAudio : copy.listenAnswer}</span>
                </button>
              </div>

              <p className="text-sm sm:text-base text-slate-800 leading-relaxed">
                {result.plainSummary}
              </p>

              {/* Signal Summary Line (clean unboxed metadata) */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-slate-700 border-y border-slate-900/10 py-3">
                <span>Urgency: {result.urgencyDetected ? 'Yes' : 'No'}</span>
                <span aria-hidden="true">·</span>
                <span>Impersonation: {result.impersonationDetected ? 'Yes' : 'No'}</span>
                <span aria-hidden="true">·</span>
                <span>OTP/PIN Ask: {result.otpOrPinRequested ? 'Yes' : 'No'}</span>
                <span aria-hidden="true">·</span>
                <span>Threat/Coercion: {result.coercionOrThreatDetected ? 'Yes' : 'No'}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">What looked risky</h3>
                  <ul className="space-y-1.5 text-xs text-slate-700 list-disc list-inside leading-relaxed">
                    {result.redFlags.length > 0 ? (
                      result.redFlags.map((flag) => <li key={flag}>{flag}</li>)
                    ) : (
                      <li>No urgent payment or credential theft clues detected.</li>
                    )}
                  </ul>
                </div>

                <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                  <h3 className="text-sm font-semibold text-slate-900">Calm next steps</h3>
                  <ol className="space-y-1.5 text-xs text-slate-700 list-decimal list-inside leading-relaxed">
                    {result.calmInstructions.map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </div>
              </div>

              <p className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Source Guidance: </span>
                {result.sourceCitation}
              </p>
            </section>

            <EscalationCard
              copy={copy}
              safeSummary={`Scam alert check: "${result.threatTitle}" (${result.verdict.toUpperCase()} risk). Do NOT share OTP or pay any money. Call 1930 if money was sent.`}
              trustedContactName={trustedContactName}
              trustedContactPhone={trustedContactPhone}
              onOpenTrustSettings={onOpenTrustSettings}
              highlightDanger={result.verdict === 'red'}
            />
          </>
        )}
      </div>
    </div>
  );
}
