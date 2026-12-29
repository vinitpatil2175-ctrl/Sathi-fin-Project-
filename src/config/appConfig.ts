import type { LanguageCode } from '../types/app';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  nativeLabel: string;
  speechLocale: string;
  ttsLocale: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', speechLocale: 'en-IN', ttsLocale: 'en-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLocale: 'hi-IN', ttsLocale: 'hi-IN' },
  { code: 'mr', label: 'Marathi', nativeLabel: 'मराठी', speechLocale: 'mr-IN', ttsLocale: 'mr-IN' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', speechLocale: 'ta-IN', ttsLocale: 'ta-IN' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', speechLocale: 'te-IN', ttsLocale: 'te-IN' },
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', speechLocale: 'bn-IN', ttsLocale: 'bn-IN' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', speechLocale: 'kn-IN', ttsLocale: 'kn-IN' },
  { code: 'hinglish', label: 'Hinglish', nativeLabel: 'Hinglish', speechLocale: 'hi-IN', ttsLocale: 'en-IN' },
];

export const INDIAN_STATES = [
  'Maharashtra',
  'Uttar Pradesh',
  'Bihar',
  'Madhya Pradesh',
  'Rajasthan',
  'Tamil Nadu',
  'Karnataka',
  'Telangana',
  'Andhra Pradesh',
  'West Bengal',
  'Gujarat',
  'Odisha',
  'Punjab',
  'Haryana',
  'Kerala',
  'Assam',
  'Jharkhand',
  'Chhattisgarh',
];

export const APP_MODEL_LABEL = 'gemini-3.5-flash-lite';

export const HELPLINES = {
  cyberCrime: {
    name: 'National Cyber Crime Helpline',
    number: '1930',
    portal: 'https://cybercrime.gov.in',
  },
  rbiSachet: {
    name: 'RBI Sachet & Ombudsman',
    number: '14448',
    portal: 'https://sachet.rbi.org.in',
  },
  kisanCallCentre: {
    name: 'Kisan Call Centre',
    number: '1800-180-1551',
    portal: 'https://pmkisan.gov.in',
  },
  cscPortal: {
    name: 'Nearest CSC Locator',
    portal: 'https://locator.csccloud.in',
  },
};

export const BRAND_IMAGES = {
  heroBanner: '/src/assets/images/hero_sathi_fin_1798574385187.jpg',
  loginBanner: '/src/assets/images/login_village_morning_1798574384740.jpg',
  loanDesk: '/src/assets/images/loan_lens_desk_1798574386143.jpg',
  scamStill: '/src/assets/images/scam_guard_still_1798574386170.jpg',
};
