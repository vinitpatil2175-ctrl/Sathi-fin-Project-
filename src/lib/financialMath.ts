import type {
  DeterministicLoanResult,
  ExtractedLoanTerms,
  LedgerEntry,
  VerdictLevel,
} from '../types/app';

/**
 * Deterministic financial math engine — ZERO LLM math allowed.
 * Calculates reducing-balance EMI, flat-rate conversion, all-inclusive APR
 * via bisection IRR solver, penalty ratios, and exact RBI regulatory citations.
 */
export function calculateLoanVerdict(terms: ExtractedLoanTerms): DeterministicLoanResult {
  const principal = Math.max(0, Number(terms.principal) || 0);
  const tenureMonths = Math.max(1, Math.min(360, Math.round(Number(terms.tenureMonths) || 12)));
  const processingFee = Math.max(0, Number(terms.processingFee) || 0);
  const upfrontDeduction = Math.max(0, Number(terms.upfrontDeduction) || 0);
  const penaltyAmount = Math.max(0, Number(terms.penaltyAmount) || 0);
  const statedRate = Math.max(0, Number(terms.statedInterestRate) || 0);

  const totalFees = processingFee + upfrontDeduction;
  const netDisbursed = Math.max(1, principal - totalFees);

  // Convert stated rate into periodic monthly rate for EMI calculation
  let monthlyRate = 0;
  let isFlatRate = false;
  let nominalAnnualRate = 0;

  switch (terms.ratePeriod) {
    case 'daily':
      monthlyRate = (statedRate / 100) * 30;
      nominalAnnualRate = statedRate * 365;
      break;
    case 'weekly':
      monthlyRate = (statedRate / 100) * 4.3333;
      nominalAnnualRate = statedRate * 52;
      break;
    case 'monthly':
      monthlyRate = statedRate / 100;
      nominalAnnualRate = statedRate * 12;
      break;
    case 'annual_flat':
      isFlatRate = true;
      nominalAnnualRate = statedRate;
      monthlyRate = statedRate / 100 / 12;
      break;
    case 'annual_reducing':
    default:
      nominalAnnualRate = statedRate;
      monthlyRate = statedRate / 100 / 12;
      break;
  }

  let emiMonthly = 0;
  let totalInstallments = 0;

  if (principal > 0) {
    if (isFlatRate) {
      const flatInterest = principal * (statedRate / 100) * (tenureMonths / 12);
      totalInstallments = principal + flatInterest;
      emiMonthly = totalInstallments / tenureMonths;
    } else if (monthlyRate === 0) {
      emiMonthly = principal / tenureMonths;
      totalInstallments = principal;
    } else {
      const factor = Math.pow(1 + monthlyRate, tenureMonths);
      emiMonthly = (principal * monthlyRate * factor) / (factor - 1);
      totalInstallments = emiMonthly * tenureMonths;
    }
  }

  // Solve for true all-inclusive monthly IRR r such that:
  // netDisbursed = sum_{t=1..n} emiMonthly / (1 + r)^t
  const effectiveMonthlyRate = solveMonthlyIrr(netDisbursed, emiMonthly, tenureMonths);
  const effectiveApr = Number(((Math.pow(1 + effectiveMonthlyRate, 12) - 1) * 100).toFixed(2));
  const totalRepayment = Number(totalInstallments.toFixed(2));
  const totalInterestAndFees = Number(Math.max(0, totalRepayment - netDisbursed).toFixed(2));
  const feePercentage = principal > 0 ? Number(((totalFees / principal) * 100).toFixed(2)) : 0;
  const penaltyToPrincipalPct =
    principal > 0 ? Number(((penaltyAmount / principal) * 100).toFixed(2)) : 0;

  const findings: { severity: VerdictLevel; title: string; detail: string }[] = [];
  const citations: string[] = [
    'RBI Fair Practices Code — Key Facts Statement (KFS) Mandate (2024)',
    'RBI Digital Lending Guidelines — All-Inclusive APR Disclosure',
  ];

  let score = 0; // 0 = green, 1-2 = yellow, >= 3 = red

  if (effectiveApr >= 30 || nominalAnnualRate >= 30) {
    score += 3;
    findings.push({
      severity: 'red',
      title: `Very high effective annual rate (${effectiveApr.toFixed(1)}% APR)`,
      detail: `When monthly/weekly rates and upfront deductions are combined, the real yearly cost exceeds standard rural bank and NBFC-MFI benchmarks (typically 9%–24% p.a.).`,
    });
    citations.push('RBI Microfinance Regulatory Benchmark (Usury & Fair Pricing Review)');
  } else if (effectiveApr >= 18) {
    score += 1;
    findings.push({
      severity: 'yellow',
      title: `Above-average effective annual rate (${effectiveApr.toFixed(1)}% APR)`,
      detail: `Compare this offer with a cooperative bank, SHG bank linkage, or PM Mudra loan before signing.`,
    });
  } else {
    findings.push({
      severity: 'green',
      title: `Transparent effective annual rate (${effectiveApr.toFixed(1)}% APR)`,
      detail: `The calculated annual cost aligns with regulated priority-sector and retail bank lending bands.`,
    });
  }

  if (isFlatRate) {
    score += 1;
    findings.push({
      severity: 'yellow',
      title: 'Flat-rate interest warning',
      detail: `Flat rates charge interest on the full starting principal even after you repay part of it. A ${statedRate}% flat rate behaves closer to ${effectiveApr.toFixed(1)}% reducing APR.`,
    });
  }

  if (feePercentage >= 5) {
    score += 2;
    findings.push({
      severity: 'red',
      title: `Heavy upfront deductions (${feePercentage.toFixed(1)}% of principal)`,
      detail: `Out of ₹${formatInr(principal)}, you receive only ₹${formatInr(netDisbursed)} in hand, while still paying interest on the full amount.`,
    });
  } else if (feePercentage >= 2) {
    score += 1;
    findings.push({
      severity: 'yellow',
      title: `Notable processing fees (${feePercentage.toFixed(1)}%)`,
      detail: `Confirm that GST and processing fees are itemized clearly inside the Key Facts Statement.`,
    });
  }

  if (penaltyToPrincipalPct >= 5) {
    score += 2;
    findings.push({
      severity: 'red',
      title: `Steep penalty charge (₹${formatInr(penaltyAmount)} / ${penaltyToPrincipalPct.toFixed(1)}%)`,
      detail:
        terms.penaltyDescription ||
        'Late penalties must be reasonable and non-compounding as per RBI penal charge guidelines.',
    });
    citations.push('RBI Fair Lending Practice — Penal Charges in Loan Accounts (2023)');
  } else if (penaltyAmount > 0) {
    findings.push({
      severity: 'yellow',
      title: `Late payment fee noted (₹${formatInr(penaltyAmount)})`,
      detail: terms.penaltyDescription || 'Ask whether this is a one-time charge or compounds daily.',
    });
  }

  if (!terms.hasKeyFactsStatement) {
    score += 1;
    findings.push({
      severity: 'yellow',
      title: 'Missing Key Facts Statement (KFS)',
      detail: 'Regulated lenders must share a 1-page KFS listing exact APR, EMI, and fees before disbursal.',
    });
  }

  if (terms.hiddenClauses.length >= 2) {
    score += 1;
    findings.push({
      severity: 'red',
      title: `${terms.hiddenClauses.length} risk clauses spotted in fine print`,
      detail: terms.hiddenClauses.slice(0, 3).join(' · '),
    });
  }

  const verdict: VerdictLevel = score >= 3 ? 'red' : score >= 1 ? 'yellow' : 'green';
  const verdictLabel =
    verdict === 'red'
      ? 'High-Risk Terms'
      : verdict === 'yellow'
        ? 'Check Carefully'
        : 'Transparent Terms';

  return {
    principal: Number(principal.toFixed(2)),
    netDisbursed: Number(netDisbursed.toFixed(2)),
    tenureMonths,
    emiMonthly: Number(emiMonthly.toFixed(2)),
    totalRepayment,
    totalInterestAndFees,
    effectiveApr,
    feePercentage,
    penaltyToPrincipalPct,
    verdict,
    verdictLabel,
    findings,
    citations: Array.from(new Set(citations)),
    formulaNote: isFlatRate
      ? `Flat-rate schedule solved via monthly bisection IRR on net disbursed ₹${formatInr(netDisbursed)} over ${tenureMonths} months.`
      : `Reducing-balance EMI formula [P·r·(1+r)^n]/[(1+r)^n - 1] with bisection IRR solver for all-inclusive APR.`,
  };
}

function solveMonthlyIrr(netDisbursed: number, emi: number, months: number): number {
  if (netDisbursed <= 0 || emi <= 0 || months <= 0) return 0;
  if (emi * months <= netDisbursed) return 0;

  let low = 0;
  let high = 1.0; // 100% per month upper bound
  for (let i = 0; i < 80; i++) {
    const mid = (low + high) / 2;
    let pv = 0;
    for (let t = 1; t <= months; t++) {
      pv += emi / Math.pow(1 + mid, t);
    }
    if (pv > netDisbursed) {
      low = mid;
    } else {
      high = mid;
    }
  }
  return (low + high) / 2;
}

export function formatInr(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export interface LedgerMetrics {
  totalIncome: number;
  totalExpense: number;
  totalSavings: number;
  totalDebt: number;
  netCashFlow: number;
  savingsRatePct: number;
  debtRatioPct: number;
  consistencyWeeks: number;
  categoryTotals: { category: string; amount: number; type: string }[];
  monthlySeries: { label: string; income: number; expense: number; savings: number }[];
}

export function computeLedgerMetrics(entries: LedgerEntry[]): LedgerMetrics {
  let totalIncome = 0;
  let totalExpense = 0;
  let totalSavings = 0;
  let totalDebt = 0;

  const categoryMap = new Map<string, { amount: number; type: string }>();
  const dateWeeks = new Set<string>();
  const monthMap = new Map<string, { income: number; expense: number; savings: number }>();

  for (const e of entries) {
    const amt = Math.max(0, Number(e.amount) || 0);
    if (e.type === 'income') totalIncome += amt;
    if (e.type === 'expense') totalExpense += amt;
    if (e.type === 'savings') totalSavings += amt;
    if (e.type === 'debt') totalDebt += amt;

    const existingCat = categoryMap.get(e.category);
    if (existingCat) {
      existingCat.amount += amt;
    } else {
      categoryMap.set(e.category, { amount: amt, type: e.type });
    }

    const d = new Date(e.date);
    if (!Number.isNaN(d.getTime())) {
      const weekKey = `${d.getFullYear()}-W${Math.ceil(d.getDate() / 7)}-${d.getMonth()}`;
      dateWeeks.add(weekKey);
      const monthKey = d.toLocaleString('en-IN', { month: 'short' });
      const bucket = monthMap.get(monthKey) || { income: 0, expense: 0, savings: 0 };
      if (e.type === 'income') bucket.income += amt;
      if (e.type === 'expense') bucket.expense += amt;
      if (e.type === 'savings') bucket.savings += amt;
      monthMap.set(monthKey, bucket);
    }
  }

  const netCashFlow = totalIncome - totalExpense - totalSavings;
  const savingsRatePct =
    totalIncome > 0 ? Number(((totalSavings / totalIncome) * 100).toFixed(1)) : 0;
  const debtRatioPct =
    totalIncome > 0 ? Number(((totalDebt / totalIncome) * 100).toFixed(1)) : 0;

  const categoryTotals = Array.from(categoryMap.entries())
    .map(([category, v]) => ({ category, amount: Math.round(v.amount), type: v.type }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  const monthlySeries = Array.from(monthMap.entries()).map(([label, v]) => ({
    label,
    income: Math.round(v.income),
    expense: Math.round(v.expense),
    savings: Math.round(v.savings),
  }));

  return {
    totalIncome: Math.round(totalIncome),
    totalExpense: Math.round(totalExpense),
    totalSavings: Math.round(totalSavings),
    totalDebt: Math.round(totalDebt),
    netCashFlow: Math.round(netCashFlow),
    savingsRatePct,
    debtRatioPct,
    consistencyWeeks: dateWeeks.size,
    categoryTotals,
    monthlySeries,
  };
}
