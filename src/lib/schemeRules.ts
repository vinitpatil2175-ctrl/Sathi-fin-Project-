import type { SchemeMatch, UserProfile } from '../types/app';

/**
 * Deterministic Government Scheme Eligibility Rules Engine.
 * Evaluates eligibility purely in TypeScript — AI only translates and explains.
 */
export function evaluateSchemes(
  profile: Pick<
    UserProfile,
    'occupation' | 'incomeBracket' | 'stateName' | 'landholdingStatus' | 'hasGirlChildUnder10'
  >,
): SchemeMatch[] {
  const results: SchemeMatch[] = [];
  const isFarmer = profile.occupation === 'farmer';
  const hasLand =
    profile.landholdingStatus === 'small_land' || profile.landholdingStatus === 'marginal_land';
  const isLowOrMidIncome =
    profile.incomeBracket === 'under_1l' || profile.incomeBracket === '1l_to_2_5l';

  // 1. PM-KISAN
  results.push({
    code: 'PM_KISAN',
    title: 'PM-KISAN Samman Nidhi',
    benefitHeadline: '₹6,000 per year direct to bank account (3 instalments of ₹2,000)',
    status: isFarmer && hasLand ? 'eligible' : isFarmer ? 'check' : 'not_applicable',
    statusLabel: isFarmer && hasLand ? 'Likely Eligible' : isFarmer ? 'Check Land Record' : 'Not Applicable',
    reason:
      isFarmer && hasLand
        ? 'Matches small/marginal landholding farmer criterion.'
        : isFarmer
          ? 'Land record ownership (7/12, Khatauni, or Patta) must be in the farmer’s name.'
          : 'Designed specifically for landholding farmer households.',
    officialCitation: 'PM-KISAN Official Operational Guidelines — Ministry of Agriculture',
    requiredDocuments: [
      'Aadhaar Card (with mobile OTP e-KYC completed)',
      'Updated land ownership record (7/12 / Khatauni / Patta)',
      'NPCI DBT-seeded Bank Passbook front page',
    ],
    mismatchTraps: [
      'Exact spelling mismatch between Aadhaar card and land record / bank passbook blocks DBT.',
      'Bank account not linked to NPCI Aadhaar mapper stops ₹2,000 instalment credit.',
    ],
    cscSteps: [
      'Ask CSC operator to verify PM-KISAN Beneficiary Status and e-KYC flag.',
      'Confirm land seeding status shows "YES".',
      'Collect printed acknowledgement slip with registration number.',
    ],
  });

  // 2. PM SVANidhi
  const isVendor = profile.occupation === 'vendor' || profile.landholdingStatus === 'shop_stall';
  results.push({
    code: 'PM_SVANIDHI',
    title: 'PM SVANidhi Micro-Credit',
    benefitHeadline: '₹10,000 to ₹50,000 collateral-free working capital + 7% interest subsidy',
    status: profile.occupation === 'vendor' ? 'eligible' : isVendor ? 'check' : 'not_applicable',
    statusLabel:
      profile.occupation === 'vendor'
        ? 'Likely Eligible'
        : isVendor
          ? 'Verify Vending Cert'
          : 'Not Applicable',
    reason:
      profile.occupation === 'vendor'
        ? 'Street and market vendors are the core beneficiary group.'
        : isVendor
          ? 'Small stall owners may qualify if holding a ULB Letter of Recommendation.'
          : 'Available strictly for urban/semi-urban street vendors.',
    officialCitation: 'MoHUA PM SVANidhi Scheme Guidelines — Collateral-Free Lending',
    requiredDocuments: [
      'Aadhaar Card linked with active mobile number',
      'Certificate of Vending / ID Card or ULB Letter of Recommendation',
      'Savings Bank Passbook',
    ],
    mismatchTraps: [
      'Phone number on Aadhaar differs from the mobile used in application OTP.',
      'Shop location ward missing or spelled differently on ULB letter.',
    ],
    cscSteps: [
      'Request PM SVANidhi first-tranche ₹10,000 online application.',
      'Ask operator to link a zero-fee UPI QR code for cashback eligibility.',
    ],
  });

  // 3. PM Mudra Yojana
  const isMicro =
    profile.occupation === 'microbusiness' ||
    profile.occupation === 'vendor' ||
    profile.occupation === 'shg';
  results.push({
    code: 'PM_MUDRA',
    title: 'PM Mudra Yojana (Shishu / Kishore)',
    benefitHeadline: 'Collateral-free business loans up to ₹50,000 (Shishu) or ₹5,00,000 (Kishore)',
    status: isMicro ? 'eligible' : 'check',
    statusLabel: isMicro ? 'Likely Eligible' : 'Optional for New Venture',
    reason: isMicro
      ? 'Non-farm micro-enterprise, SHG, and small trade units qualify without collateral.'
      : 'You may apply if launching a small dairy, tailoring, repair, or retail shop.',
    officialCitation: 'MUDRA / DFS Guidelines — Collateral-Free Micro-Enterprise Credit',
    requiredDocuments: [
      'Aadhaar Card & PAN Card (if available)',
      '6-month bank statement or SHG/Sathi-Fin Voice Ledger cash-flow summary',
      'Simple quotation of stock, machine, or shop inputs',
    ],
    mismatchTraps: [
      'Missing business activity proof or irregular cash deposits lower sanction chances.',
      'Never pay any middleman upfront "approval fees" — Mudra requires zero collateral.',
    ],
    cscSteps: [
      'Bring your printed Sathi-Fin Lender-Ready Ledger Summary.',
      'Submit through JanSamarth portal or directly at your bank branch.',
    ],
  });

  // 4. Sukanya Samriddhi Yojana
  results.push({
    code: 'SSY',
    title: 'Sukanya Samriddhi Yojana (SSY)',
    benefitHeadline: 'High-interest government-backed savings account for girl child under 10',
    status: profile.hasGirlChildUnder10 ? 'eligible' : 'not_applicable',
    statusLabel: profile.hasGirlChildUnder10 ? 'Likely Eligible' : 'Requires Girl Child < 10',
    reason: profile.hasGirlChildUnder10
      ? 'Household indicated a girl child under 10 years old.'
      : 'Enable "Girl child under 10" in your quick profile if applicable to your family.',
    officialCitation: 'Ministry of Finance — Sukanya Samriddhi Account Scheme Rules',
    requiredDocuments: [
      'Girl child’s Birth Certificate',
      'Parent/Guardian Aadhaar Card and Address Proof',
      'Minimum opening deposit of ₹250 at Post Office or bank',
    ],
    mismatchTraps: [
      'Child’s spelling on Birth Certificate must match Aadhaar when linked later.',
    ],
    cscSteps: [
      'Visit nearest Post Office or authorized public sector bank branch with birth certificate.',
      'Keep minimum ₹250/year active to avoid account freeze.',
    ],
  });

  // 5. DAY-NRLM / SHG Bank Linkage
  const isShgOrRuralLow = profile.occupation === 'shg' || (isFarmer && isLowOrMidIncome) || profile.occupation === 'dailywage';
  results.push({
    code: 'SHG_NRLM',
    title: 'DAY-NRLM Self-Help Group Linkage',
    benefitHeadline: 'Low-interest community livelihood loans (effective ~7% with prompt repayment)',
    status: profile.occupation === 'shg' ? 'eligible' : isShgOrRuralLow ? 'check' : 'not_applicable',
    statusLabel:
      profile.occupation === 'shg'
        ? 'Likely Eligible'
        : isShgOrRuralLow
          ? 'Eligible via Local SHG'
          : 'Community Group Only',
    reason:
      profile.occupation === 'shg'
        ? 'Active SHG members with regular weekly savings qualify for bank linkage.'
        : 'Joining a village Self-Help Group unlocks low-interest group loans.',
    officialCitation: 'MoRD DAY-NRLM Interest Subvention & SHG-Bank Linkage Circular',
    requiredDocuments: [
      'SHG Passbook & meeting resolution copy',
      'Member Aadhaar & individual savings bank passbook',
      'Regular weekly/monthly Panchasutra savings log',
    ],
    mismatchTraps: [
      'Gaps in meeting attendance or unrecorded cash transactions delay bank grading.',
    ],
    cscSteps: [
      'Export your Sathi-Fin Voice Ledger printout to attach with the SHG grading register.',
      'Contact your Block Mission Management Unit (BMMU) or Gram Sakhi.',
    ],
  });

  // 6. PMSBY & PMJJBY Micro-Insurance
  results.push({
    code: 'PM_SURAKSHA',
    title: 'PMSBY & PMJJBY Micro-Insurance',
    benefitHeadline: '₹2 Lakh accident cover (₹20/yr) and ₹2 Lakh life cover (₹436/yr)',
    status: 'eligible',
    statusLabel: 'Likely Eligible',
    reason: 'Available to almost every savings bank account holder aged 18–70 (PMSBY) / 18–50 (PMJJBY).',
    officialCitation: 'DFS Jan Suraksha Guidelines — Annual Auto-Debit Micro-Insurance',
    requiredDocuments: [
      'Active Savings Bank Account with Aadhaar linked',
      'Nominee name, age, and relation details',
      'Minimum balance of ₹456 before annual renewal window',
    ],
    mismatchTraps: [
      'Forgetting to register a nominee delays family claims.',
      'Zero balance on auto-debit date silently lapses the ₹20/₹436 cover.',
    ],
    cscSteps: [
      'Verify nominee spelling matches Aadhaar on the Jan Suraksha acknowledgement slip.',
      'Keep ₹500 buffer balance during May each year.',
    ],
  });

  return results;
}
