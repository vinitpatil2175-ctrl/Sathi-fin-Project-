import { useState, useEffect } from 'react';
import {
  ArrowRight,
  Calculator,
  Check,
  Mic,
  Phone,
  Scale,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { APP_MODEL_LABEL } from '../config/appConfig';
import type { UserProfile } from '../types/app';

interface TrustModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile;
  onSaveTrustedContact: (name: string, phone: string) => Promise<void>;
}

export function TrustModal({
  open,
  onClose,
  profile,
  onSaveTrustedContact,
}: TrustModalProps) {
  const [contactName, setContactName] = useState(profile.trustedContactName || '');
  const [contactPhone, setContactPhone] = useState(profile.trustedContactPhone || '');
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);

  useEffect(() => {
    setContactName(profile.trustedContactName || '');
    setContactPhone(profile.trustedContactPhone || '');
  }, [profile.trustedContactName, profile.trustedContactPhone, open]);

  if (!open) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await onSaveTrustedContact(contactName, contactPhone);
      setSavedOk(true);
      setTimeout(() => setSavedOk(false), 2000);
    } finally {
      setSaving(false);
    }
  };

  const pipeline = [
    { icon: Mic, title: 'Voice & Vision', desc: 'Regional speech or document photo captured locally.' },
    { icon: ShieldCheck, title: 'Client PII Masker', desc: 'Aadhaar, PAN, phone & account numbers redacted on-device.' },
    { icon: Scale, title: `Gemini (${APP_MODEL_LABEL})`, desc: 'Structured JSON extraction & plain translation only.' },
    { icon: Calculator, title: 'Deterministic Engine', desc: 'TypeScript calculates EMI, APR & scheme eligibility.' },
    { icon: UserCheck, title: 'Human Escalation', desc: '1-tap 1930 Cyber Crime, RBI Sachet, CSC & family alert.' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-sm p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trust-modal-title"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl border border-slate-200 p-6 space-y-6">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 id="trust-modal-title" className="text-xl font-semibold text-slate-900">
              Trust, Privacy & Compliance
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              EY Techathon 7.0 Responsible AI Architecture — Mission 1: AI for Every Citizen
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Architecture flow */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Protected Processing Pipeline</h3>
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
            {pipeline.map((step, i) => {
              const Icon = step.icon;
              return (
                <div
                  key={step.title}
                  className="relative bg-slate-50 border border-slate-200 rounded-xl p-3 flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between">
                    <Icon className="w-4 h-4 text-emerald-700" />
                    {i < pipeline.length - 1 && (
                      <ArrowRight className="w-3.5 h-3.5 text-slate-300 hidden sm:block" />
                    )}
                  </div>
                  <div className="text-xs font-semibold text-slate-900 leading-snug">{step.title}</div>
                  <p className="text-[11px] text-slate-600 leading-snug">{step.desc}</p>
                </div>
              );
            })}
          </div>
        </div>

        {/* Four guardrails */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
          <div className="border border-slate-200 rounded-xl p-4 space-y-1">
            <div className="font-semibold text-slate-900">1. Minimum Data Collection</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Raw ID photos and Aadhaar numbers are never stored in Firestore or sent to Gemini.
              Only anonymized verdict summaries are persisted per authenticated user ID.
            </p>
          </div>
          <div className="border border-slate-200 rounded-xl p-4 space-y-1">
            <div className="font-semibold text-slate-900">2. Zero-Hallucination Math</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              All EMI, reducing/flat conversion, effective APR (IRR bisection), and scheme eligibility
              checks run in deterministic TypeScript with official RBI/MoA citations.
            </p>
          </div>
          <div className="border border-slate-200 rounded-xl p-4 space-y-1">
            <div className="font-semibold text-slate-900">3. Authority Boundaries</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              The copilot refuses stock tips, guaranteed return claims, binding legal advice, and
              never asks for or accepts OTPs, UPI PINs, or CVVs. Low-light blurry images prompt a retake.
            </p>
          </div>
          <div className="border border-slate-200 rounded-xl p-4 space-y-1">
            <div className="font-semibold text-slate-900">4. Human-in-the-Loop Escalation</div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every verdict links directly to National Cyber Crime Helpline (1930), RBI Sachet
              (14448), nearest CSC checklist, and a 1-tap trusted family member alert.
            </p>
          </div>
        </div>

        {/* Trusted contact save form */}
        <form onSubmit={handleSave} className="bg-emerald-50/60 border border-emerald-200 rounded-2xl p-4 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-emerald-950">
            <Phone className="w-4 h-4 text-emerald-700" />
            <span>Emergency Trusted Family Contact</span>
          </div>
          <p className="text-xs text-emerald-900/80">
            Stored privately in your account only — never shared with any AI model. Used by the 1-tap
            “Share with Family” escalation button.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              placeholder="Name (e.g., Suresh Patil)"
              maxLength={80}
              className="min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
            <input
              type="tel"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="Mobile (+91 98XXXXXXXX)"
              maxLength={20}
              className="min-h-[44px] px-3.5 rounded-xl bg-white border border-slate-300 text-sm font-mono tabular-nums text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            />
          </div>
          <div className="flex items-center justify-end gap-3">
            {savedOk && (
              <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-800">
                <Check className="w-4 h-4" /> Saved
              </span>
            )}
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving ? 'Saving…' : 'Save Contact'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
