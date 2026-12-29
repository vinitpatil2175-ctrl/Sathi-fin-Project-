import { useState, useMemo } from 'react';
import {
  AlertTriangle,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Printer,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { INDIAN_STATES } from '../config/appConfig';
import type { UiCopy } from '../lib/i18n';
import { evaluateSchemes } from '../lib/schemeRules';
import { speakText, stopSpeaking } from '../lib/speech';
import type {
  IncomeBracket,
  LandholdingStatus,
  LanguageCode,
  OccupationType,
  SavedScheme,
  UserProfile,
} from '../types/app';
import { EscalationCard } from './EscalationCard';
import { PrivacyShieldBar } from './PrivacyShieldBar';

interface SchemesViewProps {
  language: LanguageCode;
  copy: UiCopy;
  profile: UserProfile;
  savedSchemes: SavedScheme[];
  onSaveProfile: (next: UserProfile) => Promise<void>;
  onToggleSaveScheme: (code: string, title: string, status: SavedScheme['status']) => Promise<void>;
  onOpenTrustSettings: () => void;
}

export function SchemesView({
  language,
  copy,
  profile,
  savedSchemes,
  onSaveProfile,
  onToggleSaveScheme,
  onOpenTrustSettings,
}: SchemesViewProps) {
  const [expandedCode, setExpandedCode] = useState<string | null>('PM_KISAN');
  const [explanations, setExplanations] = useState<Record<string, string>>({});
  const [spokenSummary, setSpokenSummary] = useState<string | null>(null);
  const [explaining, setExplaining] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Pure deterministic evaluation in TypeScript
  const matches = useMemo(
    () =>
      evaluateSchemes({
        occupation: profile.occupation,
        incomeBracket: profile.incomeBracket,
        stateName: profile.stateName,
        landholdingStatus: profile.landholdingStatus,
        hasGirlChildUnder10: profile.hasGirlChildUnder10,
      }),
    [
      profile.occupation,
      profile.incomeBracket,
      profile.stateName,
      profile.landholdingStatus,
      profile.hasGirlChildUnder10,
    ],
  );

  const handleFieldChange = async <K extends keyof UserProfile>(field: K, value: UserProfile[K]) => {
    const next = { ...profile, [field]: value };
    await onSaveProfile(next);
  };

  const handleExplain = async () => {
    setErrorMsg(null);
    setExplaining(true);
    stopSpeaking();
    setSpeaking(false);
    try {
      const res = await fetch('/api/schemes/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          stateName: profile.stateName,
          schemes: matches.map((m) => ({
            code: m.code,
            title: m.title,
            status: m.status,
            reason: m.reason,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || copy.errorNetwork);

      const map: Record<string, string> = {};
      for (const item of data.explanations || []) {
        map[item.code] = item.text;
      }
      setExplanations(map);
      setSpokenSummary(data.spokenSummary || null);
      if (data.spokenSummary) {
        setSpeaking(true);
        speakText(data.spokenSummary, language, () => setSpeaking(false));
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : copy.errorNetwork);
    } finally {
      setExplaining(false);
    }
  };

  const eligibleCount = matches.filter((m) => m.status === 'eligible').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Scheme-to-Form Bridge
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Match government schemes deterministically and prepare an error-free CSC checklist.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-900 hover:bg-slate-50 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4 text-emerald-700" />
          <span>Print CSC Checklist</span>
        </button>
      </div>

      {/* Print-only CSC heading */}
      <div className="hidden print-only border-b border-slate-300 pb-3 mb-4">
        <h1 className="text-xl font-bold">CSC Operator Pre-Filled Checklist — Sathi-Fin</h1>
        <p className="text-xs text-slate-600 mt-1">
          Applicant: {profile.displayName} · State: {profile.stateName} · Occupation: {profile.occupation}
        </p>
      </div>

      <div className="no-print">
        <PrivacyShieldBar label={copy.privacyBadge} compact />
      </div>

      {/* Quick Profile Form */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Quick Citizen Profile</h2>
          <span className="text-xs text-emerald-800 font-medium tabular-nums">
            {eligibleCount} likely eligible matches
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <label className="space-y-1 text-xs font-medium text-slate-700">
            Occupation
            <select
              value={profile.occupation}
              onChange={(e) => void handleFieldChange('occupation', e.target.value as OccupationType)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            >
              <option value="farmer">Farmer</option>
              <option value="vendor">Street Vendor</option>
              <option value="microbusiness">Small Shop / Business</option>
              <option value="shg">SHG / Bachat Gat Member</option>
              <option value="dailywage">Daily Wage Worker</option>
              <option value="salaried">Salaried</option>
              <option value="student">Student</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            Annual Household Income
            <select
              value={profile.incomeBracket}
              onChange={(e) => void handleFieldChange('incomeBracket', e.target.value as IncomeBracket)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            >
              <option value="under_1l">Under ₹1 Lakh</option>
              <option value="1l_to_2_5l">₹1 Lakh – ₹2.5 Lakh</option>
              <option value="2_5l_to_5l">₹2.5 Lakh – ₹5 Lakh</option>
              <option value="above_5l">Above ₹5 Lakh</option>
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            State
            <select
              value={profile.stateName}
              onChange={(e) => void handleFieldChange('stateName', e.target.value)}
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            >
              {INDIAN_STATES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </label>

          <label className="space-y-1 text-xs font-medium text-slate-700">
            Land / Stall Status
            <select
              value={profile.landholdingStatus}
              onChange={(e) =>
                void handleFieldChange('landholdingStatus', e.target.value as LandholdingStatus)
              }
              className="w-full min-h-[44px] px-3 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900"
            >
              <option value="small_land">Small Landholder</option>
              <option value="marginal_land">Marginal Landholder</option>
              <option value="landless">Landless</option>
              <option value="shop_stall">Own Shop / Stall</option>
              <option value="none">None</option>
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer min-h-[40px]">
            <input
              type="checkbox"
              checked={profile.hasGirlChildUnder10}
              onChange={(e) => void handleFieldChange('hasGirlChildUnder10', e.target.checked)}
              className="w-4 h-4 rounded accent-emerald-700"
            />
            Household has a girl child under 10 years (for Sukanya Samriddhi)
          </label>

          <button
            type="button"
            onClick={() => void handleExplain()}
            disabled={explaining}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60 flex items-center gap-2 cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            <span>{explaining ? 'Translating…' : 'Explain Matches in My Language'}</span>
          </button>
        </div>

        {errorMsg && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
            {errorMsg}
          </p>
        )}

        {spokenSummary && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <p className="text-sm text-emerald-950 leading-relaxed">{spokenSummary}</p>
            <button
              type="button"
              onClick={() => {
                if (speaking) {
                  stopSpeaking();
                  setSpeaking(false);
                } else {
                  setSpeaking(true);
                  speakText(spokenSummary, language, () => setSpeaking(false));
                }
              }}
              aria-label="Toggle audio"
              className="min-h-[36px] min-w-[36px] rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-800 shrink-0 cursor-pointer"
            >
              {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        )}
      </section>

      {/* Scheme Cards */}
      <section className="space-y-3">
        {matches.map((scheme) => {
          const isSaved = savedSchemes.some((s) => s.schemeCode === scheme.code);
          const isExpanded = expandedCode === scheme.code;
          const aiNote = explanations[scheme.code];

          return (
            <article
              key={scheme.code}
              className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-semibold">
                    {scheme.status === 'eligible' ? (
                      <span className="inline-flex items-center gap-1 text-emerald-800">
                        <CheckCircle2 className="w-3.5 h-3.5" /> {scheme.statusLabel}
                      </span>
                    ) : scheme.status === 'check' ? (
                      <span className="inline-flex items-center gap-1 text-amber-800">
                        <AlertTriangle className="w-3.5 h-3.5" /> {scheme.statusLabel}
                      </span>
                    ) : (
                      <span className="text-slate-500">{scheme.statusLabel}</span>
                    )}
                  </div>
                  <h3 className="text-lg font-semibold text-slate-900">{scheme.title}</h3>
                  <p className="text-sm text-slate-700">{scheme.benefitHeadline}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0 no-print">
                  <button
                    type="button"
                    onClick={() =>
                      void onToggleSaveScheme(
                        scheme.code,
                        scheme.title,
                        scheme.status === 'eligible' ? 'eligible' : 'saved',
                      )
                    }
                    className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-medium flex items-center gap-1.5 cursor-pointer ${
                      isSaved
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {isSaved ? (
                      <>
                        <BookmarkCheck className="w-4 h-4" /> Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="w-4 h-4" /> Save
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedCode(isExpanded ? null : scheme.code)}
                    className="min-h-[40px] min-w-[40px] rounded-xl border border-slate-200 flex items-center justify-center text-slate-600 hover:bg-slate-50 cursor-pointer"
                    aria-label="Toggle checklist details"
                  >
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{aiNote || scheme.reason}</p>

              {(isExpanded || typeof window !== 'undefined') && (
                <div className={`${isExpanded ? 'block' : 'hidden print-only'} pt-3 border-t border-slate-100 space-y-3`}>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="space-y-1.5">
                      <div className="font-semibold text-slate-900">Required Documents</div>
                      <ul className="list-disc list-inside text-slate-700 space-y-1">
                        {scheme.requiredDocuments.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-1.5">
                      <div className="font-semibold text-amber-900">Common Mismatch Traps</div>
                      <ul className="list-disc list-inside text-slate-700 space-y-1">
                        {scheme.mismatchTraps.map((t) => (
                          <li key={t}>{t}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="space-y-1 text-xs">
                    <div className="font-semibold text-slate-900">CSC Operator Steps</div>
                    <ol className="list-decimal list-inside text-slate-700 space-y-1">
                      {scheme.cscSteps.map((st) => (
                        <li key={st}>{st}</li>
                      ))}
                    </ol>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    <span className="font-semibold text-slate-700">Official Source: </span>
                    {scheme.officialCitation}
                  </p>
                </div>
              )}
            </article>
          );
        })}
      </section>

      <div className="no-print">
        <EscalationCard
          copy={copy}
          safeSummary={`Checking eligibility for ${eligibleCount} government schemes in ${profile.stateName}. Taking printed CSC checklist to verify Aadhaar/NPCI seeding.`}
          trustedContactName={profile.trustedContactName}
          trustedContactPhone={profile.trustedContactPhone}
          onOpenTrustSettings={onOpenTrustSettings}
        />
      </div>
    </div>
  );
}
