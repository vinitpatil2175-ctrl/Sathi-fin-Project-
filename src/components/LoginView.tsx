import { ShieldCheck, Globe, Mic, ArrowRight } from 'lucide-react';
import { BRAND_IMAGES, LANGUAGES } from '../config/appConfig';
import { getCopy } from '../lib/i18n';
import type { LanguageCode } from '../types/app';

interface LoginViewProps {
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  onGoogleSignIn: () => void;
  onStartDemo: () => void;
  authLoading: boolean;
  authError: string | null;
}

export function LoginView({
  language,
  onLanguageChange,
  onGoogleSignIn,
  onStartDemo,
  authLoading,
  authError,
}: LoginViewProps) {
  const copy = getCopy(language);

  return (
    <div className="min-h-screen bg-slate-50 grid grid-cols-1 lg:grid-cols-2">
      {/* Left: Editorial image panel */}
      <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-slate-900">
        <img
          src={BRAND_IMAGES.loginBanner}
          alt="Early morning view of a rural Indian cooperative and green fields"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-85"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-slate-950/20" />
        <div className="relative p-10 text-white">
          <div className="text-xl font-bold tracking-tight">Sathi-Fin</div>
          <p className="text-sm text-emerald-100 mt-1">V.A.R.U.N. 2.0 · AI for a Billion Voices</p>
        </div>
        <div className="relative p-10 space-y-4 max-w-lg text-white">
          <h2 className="text-3xl font-semibold leading-tight text-balance">
            Speak in your own language. Stay protected from unfair loans and scams.
          </h2>
          <p className="text-sm text-slate-200 leading-relaxed">
            Built for rural and semi-urban Indian families with on-device Aadhaar and phone masking,
            verified deterministic interest math, and direct 1-tap human helpline escalation.
          </p>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-emerald-200 pt-1">
            <span>8 Indian Languages</span>
            <span aria-hidden="true">·</span>
            <span>Zero-Hallucination Math</span>
            <span aria-hidden="true">·</span>
            <span>1930 Cyber Crime Ready</span>
          </div>
        </div>
      </div>

      {/* Right: Clean auth card */}
      <div className="flex flex-col justify-center items-center p-6 sm:p-10">
        <div className="w-full max-w-md space-y-7">
          {/* Mobile hero banner */}
          <div className="lg:hidden relative h-44 rounded-2xl overflow-hidden bg-slate-900">
            <img
              src={BRAND_IMAGES.loginBanner}
              alt="Rural Indian morning village scene"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-85"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent flex flex-col justify-end p-5 text-white">
              <div className="text-xl font-bold">Sathi-Fin</div>
              <p className="text-xs text-emerald-100 mt-0.5">V.A.R.U.N. 2.0 · AI for Every Citizen</p>
            </div>
          </div>

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight text-balance">
              Your trusted financial safety companion
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Check loan terms, verify suspicious SMS alerts, track daily SHG income by voice, and
              match government schemes safely.
            </p>
          </div>

          {/* Language selector */}
          <div className="space-y-2">
            <label htmlFor="login-lang" className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Globe className="w-3.5 h-3.5 text-emerald-700" />
              Preferred Language
            </label>
            <select
              id="login-lang"
              value={language}
              onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
              className="w-full min-h-[48px] px-4 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel} — {l.label}
                </option>
              ))}
            </select>
          </div>

          {authError && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs text-amber-900">
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={onGoogleSignIn}
              disabled={authLoading}
              className="w-full min-h-[52px] px-5 py-3 rounded-xl bg-emerald-700 text-white text-sm font-semibold hover:bg-emerald-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-3 cursor-pointer"
            >
              <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="currentColor"
                  d="M21.35 11.1h-9.18v2.73h5.51c-.24 1.28-.96 2.36-2.04 3.09v2.57h3.3c1.93-1.78 3.04-4.4 3.04-7.5 0-.62-.05-1.22-.16-1.8z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.57c-.91.61-2.08.97-3.45.97-2.65 0-4.9-1.79-5.7-4.2H3.06v2.65C4.74 19.72 8.19 22 12.17 22z"
                />
                <path
                  fill="currentColor"
                  d="M6.47 13.74a5.94 5.94 0 0 1 0-3.82V7.27H3.06a9.99 9.99 0 0 0 0 9.12l3.41-2.65z"
                />
                <path
                  fill="currentColor"
                  d="M12.17 6.06c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.22 3.02 14.92 2 12.17 2 8.19 2 4.74 4.28 3.06 7.27l3.41 2.65c.8-2.41 3.05-4.2 5.7-3.86z"
                />
              </svg>
              <span>{authLoading ? 'Signing in…' : copy.signInGoogle}</span>
            </button>

            <button
              type="button"
              onClick={onStartDemo}
              className="w-full min-h-[48px] px-5 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{copy.tryDemo}</span>
              <ArrowRight className="w-4 h-4 text-slate-500" />
            </button>
          </div>

          <div className="pt-2 border-t border-slate-200 flex items-start gap-2.5 text-xs text-slate-600">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {copy.privacyBadge} Sign in to sync your Voice Ledger and anonymized alerts across
              devices, or use Demo Mode immediately.
            </p>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500">
            <Mic className="w-3.5 h-3.5 text-emerald-700" />
            <span>Supports voice input & spoken answers in your browser.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
