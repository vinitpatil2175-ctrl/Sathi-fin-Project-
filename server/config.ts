// Single centralized model configuration variable.
// Swap to 'gemini-3.6-flash' when upgrading without changing any route code.
export const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

export const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English (plain, non-jargon)',
  hi: 'Hindi (हिन्दी, सरल बोलचाल की भाषा)',
  mr: 'Marathi (मराठी, सोपी भाषा)',
  ta: 'Tamil (தமிழ், எளிய பேச்சு நடை)',
  te: 'Telugu (తెలుగు, సరళమైన భాష)',
  bn: 'Bengali (বাংলা, সহজ ভাষা)',
  kn: 'Kannada (ಕನ್ನಡ, ಸರಳ ಭಾಷೆ)',
  hinglish: 'Hinglish (simple Hindi written in English letters, code-switched)',
};

/**
 * Defense-in-depth server-side PII scrubber run before forwarding
 * any text prompt to Gemini.
 */
export function scrubServerPii(text: string): string {
  return text
    .replace(/\b(otp|pin|upi\s*pin|mpin|cvv)\s*([:=\-is]+|\s)\s*(\d{3,8})\b/gi, '$1 [SECRET_PIN_REDACTED]')
    .replace(/\b[A-Z]{5}\d{4}[A-Z]\b/gi, '[PAN_REDACTED]')
    .replace(/\b(?:\d{4}[\s-]\d{4}[\s-]\d{4}|\d{12})\b/g, '[AADHAAR_REDACTED]')
    .replace(/\b\d{11,18}\b/g, '[ACCOUNT_REDACTED]')
    .replace(/(?:\+91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b/g, '[PHONE_REDACTED]');
}
