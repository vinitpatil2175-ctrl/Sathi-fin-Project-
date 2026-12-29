import { Check, Loader2 } from 'lucide-react';

interface StepProgressProps {
  steps: string[];
  activeIndex: number; // 0-based index currently running; >= steps.length means done
}

export function StepProgress({ steps, activeIndex }: StepProgressProps) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
      <div className="space-y-3">
        {steps.map((step, idx) => {
          const isDone = idx < activeIndex;
          const isActive = idx === activeIndex;
          return (
            <div key={step} className="flex items-center gap-3">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold transition-colors ${
                  isDone
                    ? 'bg-emerald-700 text-white'
                    : isActive
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-slate-100 text-slate-400'
                }`}
              >
                {isDone ? (
                  <Check className="w-4 h-4" />
                ) : isActive ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  idx + 1
                )}
              </div>
              <span
                className={`text-sm ${
                  isDone
                    ? 'text-emerald-900 font-medium'
                    : isActive
                      ? 'text-slate-900 font-semibold'
                      : 'text-slate-400'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>

      <div className="pt-2 space-y-2.5 animate-pulse" aria-hidden="true">
        <div className="h-4 bg-slate-100 rounded w-3/4" />
        <div className="h-3 bg-slate-100 rounded w-full" />
        <div className="h-3 bg-slate-100 rounded w-5/6" />
      </div>
    </div>
  );
}
