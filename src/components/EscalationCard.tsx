import { useState } from 'react';
import { Check, ExternalLink, PhoneCall, Share2, ShieldAlert, Building2 } from 'lucide-react';
import { HELPLINES } from '../config/appConfig';
import type { UiCopy } from '../lib/i18n';

interface EscalationCardProps {
  copy: UiCopy;
  safeSummary: string;
  trustedContactName?: string;
  trustedContactPhone?: string;
  onOpenTrustSettings?: () => void;
  highlightDanger?: boolean;
}

export function EscalationCard({
  copy,
  safeSummary,
  trustedContactName,
  trustedContactPhone,
  onOpenTrustSettings,
  highlightDanger = false,
}: EscalationCardProps) {
  const [sharedStatus, setSharedStatus] = useState<'idle' | 'copied'>('idle');

  const handleShareFamily = async () => {
    const cleanPhone = (trustedContactPhone || '').replace(/[^\d+]/g, '');
    const message = `Sathi-Fin Safety Check${trustedContactName ? ` for ${trustedContactName}` : ''}: ${safeSummary}\n\nVerified Helpline: 1930 (Cyber Crime) | 14448 (RBI Sachet). Never share OTP/PIN.`;

    if (cleanPhone) {
      window.location.href = `sms:${cleanPhone}?body=${encodeURIComponent(message)}`;
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({ title: 'Sathi-Fin Safety Summary', text: message });
        return;
      } catch {
        // Fall back to clipboard copy
      }
    }

    try {
      await navigator.clipboard.writeText(message);
      setSharedStatus('copied');
      setTimeout(() => setSharedStatus('idle'), 2600);
    } catch {
      setSharedStatus('idle');
    }
  };

  return (
    <section
      className={`rounded-2xl border p-5 space-y-4 ${
        highlightDanger
          ? 'bg-red-50/70 border-red-200'
          : 'bg-slate-50 border-slate-200'
      }`}
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
            highlightDanger ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-800'
          }`}
        >
          <ShieldAlert className="w-5 h-5" />
        </div>
        <div className="min-w-0">
          <h3 className="text-base font-semibold text-slate-900">{copy.escalateTitle}</h3>
          <p className="text-sm text-slate-600 mt-0.5">{copy.escalateCta}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <a
          href={`tel:${HELPLINES.cyberCrime.number}`}
          className={`flex items-center justify-between gap-2 min-h-[48px] px-4 py-2.5 rounded-xl font-medium text-sm transition-colors ${
            highlightDanger
              ? 'bg-red-700 text-white hover:bg-red-800'
              : 'bg-slate-900 text-white hover:bg-slate-800'
          }`}
        >
          <span className="flex items-center gap-2 truncate">
            <PhoneCall className="w-4 h-4 shrink-0" />
            <span className="truncate">{copy.callHelpline}</span>
          </span>
          <span className="font-mono text-xs tabular-nums shrink-0">1930</span>
        </a>

        <button
          type="button"
          onClick={handleShareFamily}
          className="flex items-center justify-center gap-2 min-h-[48px] px-4 py-2.5 rounded-xl bg-white border border-slate-300 text-slate-900 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer"
        >
          {sharedStatus === 'copied' ? (
            <>
              <Check className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>Summary Copied</span>
            </>
          ) : (
            <>
              <Share2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span className="truncate">
                {trustedContactName ? `Share with ${trustedContactName}` : copy.notifyFamily}
              </span>
            </>
          )}
        </button>

        <a
          href={HELPLINES.rbiSachet.portal}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-medium hover:border-slate-300 transition-colors"
        >
          <span className="truncate">RBI Sachet / Ombudsman (14448)</span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
        </a>

        <a
          href={HELPLINES.cscPortal.portal}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center justify-between gap-2 min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 text-xs font-medium hover:border-slate-300 transition-colors"
        >
          <span className="flex items-center gap-1.5 truncate">
            <Building2 className="w-3.5 h-3.5 shrink-0 text-slate-500" />
            <span className="truncate">Find Nearest CSC Centre</span>
          </span>
          <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
        </a>
      </div>

      {!trustedContactPhone && onOpenTrustSettings && (
        <button
          type="button"
          onClick={onOpenTrustSettings}
          className="text-xs font-medium text-emerald-800 hover:underline cursor-pointer"
        >
          Save a trusted family member’s phone number for instant 1-tap SMS alerts →
        </button>
      )}
    </section>
  );
}
