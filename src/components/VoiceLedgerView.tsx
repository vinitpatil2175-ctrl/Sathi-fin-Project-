import { useState, useRef, useEffect } from 'react';
import {
  Mic,
  MicOff,
  Plus,
  Printer,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatInr, type LedgerMetrics } from '../lib/financialMath';
import type { UiCopy } from '../lib/i18n';
import { maskSensitiveText } from '../lib/piiMasker';
import { LEDGER_SAMPLES } from '../lib/samples';
import { speakText, startVoiceCapture, stopSpeaking } from '../lib/speech';
import type { LanguageCode, LedgerEntry, LedgerType } from '../types/app';
import { PrivacyShieldBar } from './PrivacyShieldBar';
import { StepProgress } from './StepProgress';

interface VoiceLedgerViewProps {
  userName: string;
  language: LanguageCode;
  copy: UiCopy;
  prefillText?: string;
  onClearPrefill?: () => void;
  entries: LedgerEntry[];
  metrics: LedgerMetrics;
  onAddEntries: (entries: Omit<LedgerEntry, 'id' | 'ownerId'>[]) => Promise<void>;
  onDeleteEntry: (id: string) => Promise<void>;
}

export function VoiceLedgerView({
  userName,
  language,
  copy,
  prefillText,
  onClearPrefill,
  entries,
  metrics,
  onAddEntries,
  onDeleteEntry,
}: VoiceLedgerViewProps) {
  const [text, setText] = useState(prefillText || '');
  const [listening, setListening] = useState(false);
  const [stepIndex, setStepIndex] = useState(-1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [filterType, setFilterType] = useState<'all' | LedgerType>('all');
  const stopCaptureRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (prefillText) {
      setText(prefillText);
      onClearPrefill?.();
    }
  }, [prefillText, onClearPrefill]);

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
        setText(transcript);
        setListening(false);
        void handleExtract(transcript);
      },
      onError: (reason) => {
        setListening(false);
        setErrorMsg(reason === 'denied' ? copy.errorMicDenied : copy.errorNetwork);
      },
      onEnd: () => setListening(false),
    });
  };

  const handleExtract = async (overrideText?: string) => {
    const raw = (overrideText ?? text).trim();
    if (!raw) {
      setErrorMsg('Speak or type a cash entry (e.g., “Aaj doodh se 450 mile”).');
      return;
    }

    setErrorMsg(null);
    setConfirmation(null);
    setStepIndex(0);

    try {
      const masked = maskSensitiveText(raw);
      setStepIndex(1);
      const res = await fetch('/api/ledger/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: masked.maskedText,
          todayIso: new Date().toISOString().slice(0, 10),
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || copy.errorNetwork);

      const extracted = (data.entries || []) as Omit<LedgerEntry, 'id' | 'ownerId'>[];
      if (extracted.length === 0) {
        setStepIndex(-1);
        setErrorMsg('No clear rupee amount detected. Please try again with numbers.');
        return;
      }

      setStepIndex(2);
      await onAddEntries(extracted);
      setText('');
      setConfirmation(data.spokenConfirmation || `Saved ${extracted.length} entries to your ledger.`);
      setSpeaking(true);
      speakText(
        data.spokenConfirmation || `Saved ${extracted.length} entries.`,
        language,
        () => setSpeaking(false),
      );
      setStepIndex(-1);
    } catch (err) {
      setStepIndex(-1);
      setErrorMsg(err instanceof Error ? err.message : copy.errorNetwork);
    }
  };

  const filtered =
    filterType === 'all' ? entries : entries.filter((e) => e.type === filterType);

  const processing = stepIndex >= 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            SHG & Family Voice Ledger
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Speak naturally in your language. Track daily cash flow and build lender-ready proof.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-slate-300 text-sm font-medium text-slate-900 hover:bg-slate-50 flex items-center justify-center gap-2 cursor-pointer shrink-0"
        >
          <Printer className="w-4 h-4 text-emerald-700" />
          <span>Print Lender Summary</span>
        </button>
      </div>

      {/* Print-only clean header */}
      <div className="hidden print-only border-b border-slate-300 pb-4 mb-4">
        <h1 className="text-xl font-bold">V.A.R.U.N. 2.0 (Sathi-Fin) — Lender-Ready Cash-Flow Summary</h1>
        <p className="text-sm text-slate-600">
          Account Holder: {userName} · Generated: {new Date().toLocaleDateString('en-IN')} · Self-Reported Voice Ledger
        </p>
      </div>

      <div className="no-print">
        <PrivacyShieldBar label={copy.privacyBadge} compact />
      </div>

      {/* Zero-Typing Input Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 no-print">
        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-600">Try speaking or tap a sample:</div>
          <div className="flex flex-wrap gap-2">
            {LEDGER_SAMPLES.map((s) => (
              <button
                key={s.id}
                type="button"
                disabled={processing}
                onClick={() => {
                  setText(s.text);
                  void handleExtract(s.text);
                }}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 text-xs font-medium text-slate-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={handleToggleMic}
            disabled={processing}
            className={`min-h-[48px] px-5 py-2.5 rounded-xl font-semibold text-sm flex items-center justify-center gap-2 shrink-0 cursor-pointer transition-colors ${
              listening
                ? 'bg-red-700 text-white'
                : 'bg-emerald-700 text-white hover:bg-emerald-800'
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            <span>{listening ? copy.stopListening : 'Speak Entry'}</span>
          </button>

          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="e.g., Aaj doodh se 450 mile, Ramesh ko 200 chara diya, 100 bachat gat mein dale"
            className="flex-1 min-w-0 min-h-[48px] px-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:bg-white"
          />

          <button
            type="button"
            onClick={() => void handleExtract()}
            disabled={processing || !text.trim()}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-40 flex items-center justify-center gap-1.5 cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add</span>
          </button>
        </div>

        {errorMsg && (
          <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-xl px-4 py-2.5">
            {errorMsg}
          </p>
        )}

        {confirmation && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-3 flex items-center justify-between gap-3">
            <span className="text-sm text-emerald-950">{confirmation}</span>
            <button
              type="button"
              onClick={() => {
                if (speaking) {
                  stopSpeaking();
                  setSpeaking(false);
                } else {
                  setSpeaking(true);
                  speakText(confirmation, language, () => setSpeaking(false));
                }
              }}
              aria-label="Play confirmation"
              className="min-h-[36px] min-w-[36px] rounded-lg bg-white border border-emerald-200 flex items-center justify-center text-emerald-800 shrink-0 cursor-pointer"
            >
              {speaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        )}
      </section>

      {processing && (
        <StepProgress
          steps={[
            '1. Masking private identifiers…',
            '2. Extracting amounts & categories…',
            '3. Saving to your ledger…',
          ]}
          activeIndex={stepIndex}
        />
      )}

      {/* Summary KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Total Income</div>
          <div className="text-2xl font-bold text-emerald-800 tabular-nums mt-1">
            ₹{formatInr(metrics.totalIncome)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Total Expenses</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            ₹{formatInr(metrics.totalExpense)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">SHG & Savings</div>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            ₹{formatInr(metrics.totalSavings)}
          </div>
          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
            {metrics.savingsRatePct}% savings rate
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Net Cash Flow</div>
          <div className="text-2xl font-bold text-slate-900 tabular-nums mt-1">
            ₹{formatInr(metrics.netCashFlow)}
          </div>
          <div className="text-xs text-slate-500 tabular-nums mt-0.5">
            {metrics.consistencyWeeks} active weeks
          </div>
        </div>
      </section>

      {/* Chart + Category Breakdown */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Cash-Flow Consistency</h2>
          {metrics.monthlySeries.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">
              Add entries to view your monthly income, expense, and savings trend.
            </p>
          ) : (
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#475569' }} />
                  <YAxis tick={{ fontSize: 12, fill: '#475569' }} />
                  <Tooltip formatter={(val: unknown) => `₹${formatInr(Number(val) || 0)}`} />
                  <Bar dataKey="income" name="Income" fill="#047857" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="expense" name="Expense" fill="#64748b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="savings" name="Savings" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h2 className="text-base font-semibold text-slate-900">Top Categories</h2>
          {metrics.categoryTotals.length === 0 ? (
            <p className="text-sm text-slate-500 py-10 text-center">No categories yet.</p>
          ) : (
            <div className="space-y-3">
              {metrics.categoryTotals.map((cat) => {
                const max = Math.max(1, metrics.categoryTotals[0].amount);
                const pct = Math.min(100, Math.round((cat.amount / max) * 100));
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-800">{cat.category}</span>
                      <span className="tabular-nums font-semibold text-slate-900">
                        ₹{formatInr(cat.amount)}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          cat.type === 'income'
                            ? 'bg-emerald-700'
                            : cat.type === 'savings'
                              ? 'bg-emerald-500'
                              : cat.type === 'debt'
                                ? 'bg-red-600'
                                : 'bg-slate-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Ledger Transaction Table */}
      <section className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-slate-900">Recorded Transactions</h2>
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-xl no-print">
            {(['all', 'income', 'expense', 'savings', 'debt'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`min-h-[34px] px-3 py-1 text-xs font-medium rounded-lg capitalize transition-colors cursor-pointer ${
                  filterType === t
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <p className="text-sm text-slate-500 py-6 text-center">
            No transactions match this filter yet.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {filtered.map((entry) => (
              <div key={entry.id} className="py-3 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-slate-900 truncate">
                    {entry.category}
                    {entry.counterparty && (
                      <span className="text-slate-500 font-normal"> · {entry.counterparty}</span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {entry.date} · <span className="capitalize">{entry.type}</span>
                    {entry.note ? ` · ${entry.note}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className={`text-sm font-bold tabular-nums ${
                      entry.type === 'income'
                        ? 'text-emerald-700'
                        : entry.type === 'savings'
                          ? 'text-emerald-800'
                          : entry.type === 'debt'
                            ? 'text-red-700'
                            : 'text-slate-900'
                    }`}
                  >
                    {entry.type === 'income' ? '+' : entry.type === 'savings' ? '↗ ' : '-'}₹
                    {formatInr(entry.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void onDeleteEntry(entry.id)}
                    aria-label="Delete entry"
                    className="no-print min-h-[38px] min-w-[38px] rounded-lg flex items-center justify-center text-slate-400 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
