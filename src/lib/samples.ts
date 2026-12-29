export interface SampleDoc {
  id: string;
  label: string;
  badge: string;
  text: string;
}

export const LOAN_SAMPLES: SampleDoc[] = [
  {
    id: 'fair_bank',
    label: 'Fair Bank Mudra Offer',
    badge: 'Low Risk Demo',
    text: `JAN SAHAYATA GRAMEEN BANK — Key Facts Statement (KFS)
Borrower Aadhaar: 4829 7310 5542 | Mobile: 98765 43210
Loan Type: PM Mudra Kishore Dairy Expansion Loan
Sanctioned Principal: Rs. 50,000
Interest Rate: 10.5% per annum (reducing balance)
Tenure: 24 months
Processing Fee: Rs. 500 (1% including GST)
Upfront Deductions: Rs. 0
Prepayment Penalty: NIL (zero foreclosure fee)
Late Payment Charge: Rs. 150 one-time per missed installment
Auto-Debit: NACH mandate with 7-day advance SMS alert.
Grievance Officer: Toll-free 1800-180-1234`,
  },
  {
    id: 'predatory_app',
    label: 'Predatory Loan Note',
    badge: 'High Risk Demo',
    text: `FAST CASH RUPEE HAND-LOAN AGREEMENT
Applicant: Ramesh Patil | Aadhaar: 6591 2248 9017 | PAN: ABCDE1234F | A/c: 32908844123456
Loan Amount: Rs. 20,000
Interest: 4% per month flat (Rs. 800 fixed every month)
Tenure: 6 months
Upfront File Charge & Insurance Deducted from Cash: Rs. 2,400
Late Penalty: Rs. 500 per day compounding if delayed by even 2 hours!
Special Clause: Borrower grants full access to phone contacts & photos for recovery reminders. Prepayment not allowed without full 6-month interest penalty. No Key Facts Statement issued.`,
  },
];

export const SCAM_SAMPLES: SampleDoc[] = [
  {
    id: 'kyc_otp',
    label: 'Fake KYC OTP SMS',
    badge: 'Phishing Demo',
    text: `URGENT ALERT: Dear Customer A/c 440199228833 will be BLOCKED TODAY within 2 hours because your PAN/KYC expired. Immediately update at http://sbi-kyc-fast.xyz or call Officer Sharma at +91 98234 56789. Share 6-digit OTP 482910 to avoid account freeze.`,
  },
  {
    id: 'loan_threat',
    label: 'Instant ₹50k Loan Threat',
    badge: 'Coercion Demo',
    text: `FINAL LEGAL NOTICE from InstantRupee App! Your Rs. 50,000 fast loan due date passed. Pay Rs. 18,500 processing & penalty fee to UPI instanthelp@ybl within 30 MINUTES or we will send your edited photo to all family contacts from your phone list. Police complaint ready. Do not call anyone.`,
  },
];

export const LEDGER_SAMPLES: { id: string; label: string; text: string }[] = [
  {
    id: 'hinglish_dairy',
    label: 'Dairy & SHG (Hinglish)',
    text: 'Aaj doodh se 450 mile, Ramesh ko 200 chara diya, 100 bachat gat mein dale',
  },
  {
    id: 'hindi_kirana',
    label: 'Kirana Shop (Hindi)',
    text: 'आज किराना बिक्री से 1200 रुपये आए, थोक सामान के 650 दिए और 200 रुपये बचत खाते में रखे',
  },
  {
    id: 'marathi_farm',
    label: 'Farm Produce (Marathi)',
    text: 'आज भाजीपाला विकून 850 रुपये मिळाले, बियाणासाठी 300 खर्च झाले आणि बचत गटात 150 जमा केले',
  },
];
