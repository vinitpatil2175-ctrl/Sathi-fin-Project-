export type LanguageCode = 'en' | 'hi' | 'mr' | 'ta' | 'te' | 'bn' | 'kn' | 'hinglish';

export type AppTab = 'home' | 'loan' | 'scam' | 'ledger' | 'schemes';

export type VerdictLevel = 'green' | 'yellow' | 'red';

export type LedgerType = 'income' | 'expense' | 'savings' | 'debt';

export type OccupationType =
  | 'farmer'
  | 'vendor'
  | 'microbusiness'
  | 'shg'
  | 'salaried'
  | 'dailywage'
  | 'student';

export type IncomeBracket = 'under_1l' | '1l_to_2_5l' | '2_5l_to_5l' | 'above_5l';

export type LandholdingStatus =
  | 'small_land'
  | 'marginal_land'
  | 'landless'
  | 'shop_stall'
  | 'none';

export interface UserProfile {
  ownerId: string;
  displayName: string;
  language: LanguageCode;
  trustedContactName: string;
  trustedContactPhone: string;
  occupation: OccupationType;
  incomeBracket: IncomeBracket;
  stateName: string;
  landholdingStatus: LandholdingStatus;
  hasGirlChildUnder10: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface LedgerEntry {
  id: string;
  ownerId: string;
  date: string;
  type: LedgerType;
  category: string;
  amount: number;
  counterparty: string;
  note: string;
  createdAt?: string | number;
}

export interface ScanSummary {
  id: string;
  ownerId: string;
  module: 'loan' | 'scam';
  title: string;
  verdict: VerdictLevel;
  summary: string;
  sourceCitation: string;
  principal?: number;
  effectiveApr?: number;
  emiMonthly?: number;
  createdAt?: string | number;
}

export interface SavedScheme {
  id: string;
  ownerId: string;
  schemeCode: string;
  schemeTitle: string;
  status: 'eligible' | 'check' | 'saved';
  createdAt?: string | number;
}

export interface MaskingReport {
  maskedText: string;
  aadhaarCount: number;
  panCount: number;
  phoneCount: number;
  accountCount: number;
  secretPinCount: number;
  totalMasked: number;
  tags: string[];
}

export interface ExtractedLoanTerms {
  documentTitle: string;
  principal: number;
  statedInterestRate: number;
  ratePeriod: 'monthly' | 'weekly' | 'daily' | 'annual_flat' | 'annual_reducing';
  tenureMonths: number;
  processingFee: number;
  upfrontDeduction: number;
  penaltyAmount: number;
  penaltyDescription: string;
  hiddenClauses: string[];
  hasPrepaymentPenalty: boolean;
  hasAutoDebitMandate: boolean;
  hasKeyFactsStatement: boolean;
  documentConfidence: number;
  isBlurryOrUnreadable: boolean;
  isRefusalRequired: boolean;
  refusalReason: string;
  plainSummary: string;
  spokenSummary: string;
  nextSteps: string[];
}

export interface DeterministicLoanResult {
  principal: number;
  netDisbursed: number;
  tenureMonths: number;
  emiMonthly: number;
  totalRepayment: number;
  totalInterestAndFees: number;
  effectiveApr: number;
  feePercentage: number;
  penaltyToPrincipalPct: number;
  verdict: VerdictLevel;
  verdictLabel: string;
  findings: { severity: VerdictLevel; title: string; detail: string }[];
  citations: string[];
  formulaNote: string;
}

export interface ScamAnalysisResult {
  verdict: VerdictLevel;
  threatTitle: string;
  riskCategory: string;
  urgencyDetected: boolean;
  impersonationDetected: boolean;
  otpOrPinRequested: boolean;
  suspiciousLinkDetected: boolean;
  coercionOrThreatDetected: boolean;
  redFlags: string[];
  calmInstructions: string[];
  plainSummary: string;
  spokenSummary: string;
  sourceCitation: string;
  isRefusalRequired: boolean;
  refusalReason: string;
}

export interface SchemeMatch {
  code: string;
  title: string;
  benefitHeadline: string;
  status: 'eligible' | 'check' | 'not_applicable';
  statusLabel: string;
  reason: string;
  officialCitation: string;
  requiredDocuments: string[];
  mismatchTraps: string[];
  cscSteps: string[];
  aiExplanation?: string;
}
