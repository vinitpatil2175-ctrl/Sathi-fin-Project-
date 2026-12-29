import { ShieldCheck } from 'lucide-react';
import type { MaskingReport } from '../types/app';

interface PrivacyShieldBarProps {
  label: string;
  maskReport?: MaskingReport | null;
  compact?: boolean;
}

export function PrivacyShieldBar({ label, maskReport, compact = false }: PrivacyShieldBarProps) {
  return (
    <div
      className={`flex flex-wrap items-center justify-between gap-2 bg-emerald-50/80 border border-emerald-200/80 text-emerald-900 rounded-xl ${
        compact ? 'px-3 py-2 text-xs' : 'px-4 py-2.5 text-sm'
      }`}
    >
      <div className="flex items-center gap-2 min-w-0">
        <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
        <span className="font-medium leading-snug">{label}</span>
      </div>
      {maskReport && maskReport.totalMasked > 0 && (
        <span className="text-xs text-emerald-800 font-medium tabular-nums">
          Redacted: {maskReport.tags.join(' · ')}
        </span>
      )}
    </div>
  );
}
