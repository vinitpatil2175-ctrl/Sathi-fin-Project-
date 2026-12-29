import { useState, useRef, useEffect } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileText,
  RefreshCw,
  ShieldAlert,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { BRAND_IMAGES } from '../config/appConfig';
import { calculateLoanVerdict, formatInr } from '../lib/financialMath';
import type { UiCopy } from '../lib/i18n';
import { maskSensitiveText, sanitizeImageClientSide } from '../lib/piiMasker';
import { LOAN_SAMPLES } from '../lib/samples';
import { speakText, stopSpeaking } from '../lib/speech';
import type {
  DeterministicLoanResult,
  ExtractedLoanTerms,
  LanguageCode,
  MaskingReport,
  ScanSummary,
} from '../types/app';
import { EscalationCard } from './EscalationCard';
import { PrivacyShieldBar } from './PrivacyShieldBar';
import { StepProgress } from './StepProgress';

interface LoanLensViewProps {
  language: LanguageCode;
  copy: UiCopy;
  prefillText?: string;
  onClearPrefill?: () => void;
  trustedContactName?: string;
  trustedContactPhone?: string;
  onOpenTrustSettings: () => void;
  onSaveScan: (scan: Omit<ScanSummary, 'id' | 'ownerId'>) => Promise<void>;
}

export function LoanLensView({
  language,
  copy,
  prefillText,
  onClearPrefill,
  trustedContactName,
  trustedContactPhone,
  onOpenTrustSettings,
  onSaveScan,
}: LoanLensViewProps) {
  const [inputText, setInputText] = useState(prefillText || '');
  const [maskTopStrip, setMaskTopStrip] = useState(true);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(null);
  const [maskReport, setMaskReport] = useState<MaskingReport | null>(null);
  const [stepIndex, setStepIndex] = useState(-1); // -1 = idle
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedLoanTerms | null>(null);
  const [verdictResult, setVerdictResult] = useState<DeterministicLoanResult | null>(null);
  const [showBreakdown, setShowBreakdown] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (prefillText) {
      setInputText(prefillText);
      onClearPrefill?.();
    }
  }, [prefillText, onClearPrefill]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    try {
      const clean = await sanitizeImageClientSide(file, { maskTopStrip });
      setImagePreview(clean.dataUrl);
      setImagePayload({ base64: clean.base64, mimeType: clean.mimeType });
    } catch {
      setErrorMsg('Could not read that photo. Please try a clear JPG or PNG image.');
    }
  };

  const runAnalysis = async (overrideText?: string) => {
    const raw = (overrideText ?? inputText).trim();
    if (!raw && !imagePayload) {
      setErrorMsg('Paste loan terms, upload a document photo, or tap a sample offer below.');
      return;
    }

    setErrorMsg(null);
    setExtracted(null);
    setVerdictResult(null);
    setShowBreakdown(false);
    stopSpeaking();
    setSpeaking(false);

    // Step 1: Client-side PII Masking
    setStepIndex(0);
    const report = maskSensitiveText(raw);
    setMaskReport(report);

    try {
      // Step 2: Gemini structured extraction (no math)
      setStepIndex(1);
      const res = await fetch('/api/loan/analyze', {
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

      // Step 3: Deterministic TypeScript Math
      setStepIndex(2);
      const terms = data.extracted as ExtractedLoanTerms;
      setExtracted(terms);

      if (!terms.isBlurryOrUnreadable && !terms.isRefusalRequired && terms.principal > 0) {
        const calc = calculateLoanVerdict(terms);
        setVerdictResult(calc);

        await onSaveScan({
          module: 'loan',
          title: terms.documentTitle || 'Loan Offer Check',
          verdict: calc.verdict,
          summary: terms.plainSummary.slice(0, 480),
          sourceCitation: calc.citations[0] || 'RBI Fair Practices Code',
          principal: calc.principal,
          effectiveApr: calc.effectiveApr,
          emiMonthly: calc.emiMonthly,
        });
      }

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
    if (extracted?.spokenSummary) {
      setSpeaking(true);
      speakText(extracted.spokenSummary, language, () => setSpeaking(false));
    }
  };

  const processing = stepIndex >= 0 && stepIndex < 3;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bima & Loan Lens</h1>
          <p className="text-sm text-slate-600 mt-1">
            Decode fine print, hidden fees, and real annual interest before you sign.
          </p>
        </div>
        <span className="text-xs text-slate-500">Zero-hallucination deterministic math</span>
      </div>

      <PrivacyShieldBar label={copy.privacyBadge} maskReport={maskReport} />

      {/* Input Card */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          {/* One-tap Judge Samples */}
          <div className="space-y-2">
            <div className="text-xs font-semibold text-slate-600">Try a sample offer in 1 tap:</div>
            <div className="flex flex-wrap gap-2">
              {LOAN_SAMPLES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={processing}
                  onClick={() => {
                    setImagePreview(null);
                    setImagePayload(null);
                    setInputText(s.text);
                    void runAnalysis(s.text);
                  }}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-medium text-slate-800 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {s.label} · <span className="text-slate-500">{s.badge}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="loan-text" className="text-sm font-medium text-slate-800">
              Loan letter, moneylender note, or insurance text
            </label>
            <textarea
              id="loan-text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              rows={5}
              placeholder="Paste loan terms, processing fee, monthly/weekly interest, and penalty clauses…"
              className="w-full p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white resize-y"
            />
          </div>

          {/* Photo upload */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleFileChange}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
              >
                <Camera className="w-4 h-4 text-emerald-700" />
                <span>Scan Photo</span>
              </button>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer min-h-[44px]">
                <input
                  type="checkbox"
                  checked={maskTopStrip}
                  onChange={(e) => setMaskTopStrip(e.target.checked)}
                  className="w-4 h-4 rounded accent-emerald-700"
                />
                Mask top ID strip on photo
              </label>
            </div>

            <button
              type="button"
              onClick={() => void runAnalysis()}
              disabled={processing}
              className="min-h-[48px] px-6 py-2.5 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 transition-colors flex items-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              <span>{processing ? 'Checking…' : 'Check Loan Terms'}</span>
            </button>
          </div>

          {imagePreview && (
            <div className="relative rounded-xl overflow-hidden border border-slate-200 max-h-56 bg-slate-100">
              <img
                src={imagePreview}
                alt="Sanitized loan document preview"
                className="w-full max-h-56 object-contain"
              />
              <button
                type="button"
                onClick={() => {
                  setImagePreview(null);
                  setImagePayload(null);
                }}
                aria-label="Remove image"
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
                onClick={() => void runAnalysis()}
                className="text-xs font-semibold text-amber-900 inline-flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" /> {copy.retry}
              </button>
            </div>
          )}
        </div>

        {/* Side visual tip */}
        <div className="hidden lg:flex lg:col-span-4 flex-col justify-between bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="h-44 overflow-hidden">
            <img
              src={BRAND_IMAGES.loanDesk}
              alt="Smartphone scanning a printed loan booklet on a sunlit wooden desk"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-5 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">Tips for clear scans</h3>
            <ul className="text-xs text-slate-600 space-y-1.5 leading-relaxed">
              <li>Place paper flat near natural daylight.</li>
              <li>Avoid blurry shadows over interest numbers.</li>
              <li>Personal Aadhaar, PAN, and phone numbers are redacted automatically before processing.</li>
            </ul>
          </div>
        </div>
      </section>

      {/* Step Indicator */}
      {processing && (
        <StepProgress
          steps={[
            '1. Masking private IDs on your device…',
            '2. Extracting clauses & fees…',
            '3. Running verified EMI & APR math…',
          ]}
          activeIndex={stepIndex}
        />
      )}

      {/* Results Anchor */}
      <div ref={resultRef} className="space-y-4">
        {extracted && (extracted.isBlurryOrUnreadable || extracted.isRefusalRequired) && (
          <section className="rounded-2xl bg-amber-50 border border-amber-200 p-6 space-y-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-6 h-6 text-amber-700 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <h2 className="text-lg font-semibold text-slate-900">
                  {extracted.isBlurryOrUnreadable
                    ? 'Cannot verify clearly — please retake photo'
                    : 'Outside safe guidance boundary'}
                </h2>
                <p className="text-sm text-slate-700 leading-relaxed">
                  {extracted.refusalReason || extracted.plainSummary}
                </p>
              </div>
            </div>
          </section>
        )}

        {extracted && verdictResult && (
          <>
            {/* Traffic-Light Verdict Card */}
            <section
              className={`rounded-2xl border p-6 space-y-4 ${
                verdictResult.verdict === 'red'
                  ? 'bg-red-50/70 border-red-200'
                  : verdictResult.verdict === 'yellow'
                    ? 'bg-amber-50/70 border-amber-200'
                    : 'bg-emerald-50/70 border-emerald-200'
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div
                    className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                      verdictResult.verdict === 'red'
                        ? 'bg-red-100 text-red-700'
                        : verdictResult.verdict === 'yellow'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                    }`}
                  >
                    {verdictResult.verdict === 'red' ? (
                      <ShieldAlert className="w-6 h-6" />
                    ) : verdictResult.verdict === 'yellow' ? (
                      <AlertTriangle className="w-6 h-6" />
                    ) : (
                      <CheckCircle2 className="w-6 h-6" />
                    )}
                  </div>
                  <div>
                    <div
                      className={`text-xs font-bold uppercase tracking-wider ${
                        verdictResult.verdict === 'red'
                          ? 'text-red-800'
                          : verdictResult.verdict === 'yellow'
                            ? 'text-amber-800'
                            : 'text-emerald-800'
                      }`}
                    >
                      {verdictResult.verdictLabel}
                    </div>
                    <h2 className="text-xl font-bold text-slate-900 mt-0.5">
                      {extracted.documentTitle}
                    </h2>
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
                {extracted.plainSummary}
              </p>

              {/* Key Verified Metrics Row */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
                  <div className="text-[11px] text-slate-500">True Effective APR</div>
                  <div
                    className={`text-xl font-bold tabular-nums mt-0.5 ${
                      verdictResult.effectiveApr >= 30
                        ? 'text-red-700'
                        : verdictResult.effectiveApr >= 18
                          ? 'text-amber-800'
                          : 'text-emerald-800'
                    }`}
                  >
                    {verdictResult.effectiveApr.toFixed(1)}%
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
                  <div className="text-[11px] text-slate-500">Monthly EMI</div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    ₹{formatInr(verdictResult.emiMonthly)}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
                  <div className="text-[11px] text-slate-500">Cash In Hand</div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    ₹{formatInr(verdictResult.netDisbursed)}
                  </div>
                </div>
                <div className="bg-white rounded-xl border border-slate-200/80 p-3.5">
                  <div className="text-[11px] text-slate-500">Total Cost Above Cash</div>
                  <div className="text-xl font-bold text-slate-900 tabular-nums mt-0.5">
                    ₹{formatInr(verdictResult.totalInterestAndFees)}
                  </div>
                </div>
              </div>

              {/* Progressive Disclosure Toggle */}
              <button
                type="button"
                onClick={() => setShowBreakdown((v) => !v)}
                className="min-h-[44px] w-full sm:w-auto px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-semibold text-slate-900 flex items-center justify-center gap-2 hover:bg-slate-50 cursor-pointer"
              >
                <span>{showBreakdown ? copy.hideBreakdown : copy.viewBreakdown}</span>
                {showBreakdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
              </button>

              {showBreakdown && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="space-y-2.5">
                    <h3 className="text-sm font-semibold text-slate-900">Verified Findings</h3>
                    {verdictResult.findings.map((f) => (
                      <div key={f.title} className="border-b border-slate-100 pb-2.5 last:border-0 last:pb-0">
                        <div
                          className={`text-sm font-semibold ${
                            f.severity === 'red'
                              ? 'text-red-700'
                              : f.severity === 'yellow'
                                ? 'text-amber-800'
                                : 'text-emerald-800'
                          }`}
                        >
                          {f.title}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">{f.detail}</p>
                      </div>
                    ))}
                  </div>

                  {extracted.nextSteps.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-slate-100">
                      <h3 className="text-sm font-semibold text-slate-900">What to ask before signing</h3>
                      <ul className="list-disc list-inside text-xs text-slate-700 space-y-1">
                        {extracted.nextSteps.map((st) => (
                          <li key={st}>{st}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="pt-2 border-t border-slate-100 text-xs text-slate-500 space-y-1">
                    <div className="font-mono text-[11px]">{verdictResult.formulaNote}</div>
                    <div>
                      <span className="font-semibold text-slate-700">Grounded Sources: </span>
                      {verdictResult.citations.join(' · ')}
                    </div>
                  </div>
                </div>
              )}
            </section>

            <EscalationCard
              copy={copy}
              safeSummary={`Loan check "${extracted.documentTitle}" flagged as ${verdictResult.verdictLabel} (${verdictResult.effectiveApr.toFixed(1)}% Effective APR, EMI ₹${formatInr(verdictResult.emiMonthly)}).`}
              trustedContactName={trustedContactName}
              trustedContactPhone={trustedContactPhone}
              onOpenTrustSettings={onOpenTrustSettings}
              highlightDanger={verdictResult.verdict === 'red'}
            />
          </>
        )}
      </div>
    </div>
  );
}
