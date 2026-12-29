import type { AppTab, LanguageCode } from '../types/app';

export interface UiCopy {
  brandTitle: string;
  brandSubtitle: string;
  nav: Record<AppTab, string>;
  greetingPrefix: string;
  privacyBadge: string;
  tapToSpeak: string;
  listening: string;
  stopListening: string;
  voiceHint: string;
  trustButton: string;
  signOut: string;
  signInGoogle: string;
  tryDemo: string;
  demoTag: string;
  errorMicDenied: string;
  errorNetwork: string;
  switchToText: string;
  retry: string;
  listenAnswer: string;
  stopAudio: string;
  viewBreakdown: string;
  hideBreakdown: string;
  escalateTitle: string;
  escalateCta: string;
  notifyFamily: string;
  callHelpline: string;
  authorityNotice: string;
  monthlyCashFlow: string;
  activeAlerts: string;
  savedSchemes: string;
  privacyShieldLabel: string;
  shieldProtected: string;
}

const EN: UiCopy = {
  brandTitle: 'Sathi-Fin',
  brandSubtitle: 'V.A.R.U.N. 2.0 financial safety copilot',
  nav: {
    home: 'Home',
    loan: 'Loan Lens',
    scam: 'Scam Guard',
    ledger: 'Voice Ledger',
    schemes: 'Schemes',
  },
  greetingPrefix: 'Namaste',
  privacyBadge: 'Privacy Shield Active: Personal IDs masked before AI processing.',
  tapToSpeak: 'Tap to Speak',
  listening: 'Listening… speak clearly',
  stopListening: 'Stop',
  voiceHint: 'Ask to check a loan, spot a scam message, add a milk sale, or find schemes.',
  trustButton: 'Trust & Privacy',
  signOut: 'Sign Out',
  signInGoogle: 'Sign in with Google',
  tryDemo: 'Try Demo Mode (No Account)',
  demoTag: 'Demo Mode',
  errorMicDenied: 'Microphone permission was paused. You can type or tap a sample instead.',
  errorNetwork: 'Connection is slow right now. Please try again in a moment.',
  switchToText: 'Switch to Text Input',
  retry: 'Retry',
  listenAnswer: 'Listen Aloud',
  stopAudio: 'Stop Audio',
  viewBreakdown: 'View Verified Breakdown',
  hideBreakdown: 'Hide Breakdown',
  escalateTitle: 'Escalate to Human Help',
  escalateCta: 'Need a real expert? Use verified free help below.',
  notifyFamily: 'Share Safe Summary with Family',
  callHelpline: 'Call 1930 Cyber Crime Helpline',
  authorityNotice: 'Educational guidance only — never share OTP, UPI PIN, or CVV with anyone.',
  monthlyCashFlow: 'Net Cash Flow',
  activeAlerts: 'Saved Alerts',
  savedSchemes: 'Scheme Matches',
  privacyShieldLabel: 'Privacy Shield',
  shieldProtected: 'On-device masking ready',
};

const HI: UiCopy = {
  ...EN,
  brandSubtitle: 'आपका वित्तीय सुरक्षा साथी',
  nav: {
    home: 'होम',
    loan: 'लोन लेंस',
    scam: 'स्कैम गार्ड',
    ledger: 'वॉयस खाता',
    schemes: 'योजनाएं',
  },
  greetingPrefix: 'नमस्ते',
  privacyBadge: 'प्राइवेसी शील्ड सक्रिय: AI से पहले आपके निजी नंबर छुपाए जाते हैं।',
  tapToSpeak: 'बोलने के लिए दबाएं',
  listening: 'सुन रहे हैं… साफ बोलें',
  stopListening: 'रोकें',
  voiceHint: 'लोन जांचें, संदिग्ध संदेश परखें, आज की आय लिखें या सरकारी योजना खोजें।',
  trustButton: 'सुरक्षा और नियम',
  signOut: 'लॉग आउट',
  signInGoogle: 'Google से साइन इन करें',
  tryDemo: 'डेमो मोड आज़माएं (बिना खाता)',
  demoTag: 'डेमो मोड',
  errorMicDenied: 'माइक्रोफ़ोन अनुमति नहीं मिली। आप लिख सकते हैं या सैंपल चुन सकते हैं।',
  errorNetwork: 'नेटवर्क धीमा है। कृपया थोड़ी देर बाद फिर प्रयास करें।',
  switchToText: 'लिखकर बताएं',
  retry: 'पुनः प्रयास',
  listenAnswer: 'बोलकर सुनें',
  stopAudio: 'आवाज़ रोकें',
  viewBreakdown: 'सत्यापित गणित देखें',
  hideBreakdown: 'गणित छुपाएं',
  escalateTitle: 'सरकारी / मानवीय सहायता लें',
  escalateCta: 'किसी भरोसेमंद विशेषज्ञ से तुरंत बात करें।',
  notifyFamily: 'परिवार को सुरक्षित सारांश भेजें',
  callHelpline: '1930 साइबर क्राइम हेल्पलाइन',
  authorityNotice: 'केवल जानकारी हेतु — कभी किसी को OTP, UPI PIN या CVV न बताएं।',
  monthlyCashFlow: 'शुद्ध नकदी प्रवाह',
  activeAlerts: 'सुरक्षित अलर्ट',
  savedSchemes: 'योग्य योजनाएं',
  privacyShieldLabel: 'प्राइवेसी शील्ड',
  shieldProtected: 'फ़ोन पर ही सुरक्षा सक्रिय',
};

const MR: UiCopy = {
  ...HI,
  brandSubtitle: 'तुमचा आर्थिक सुरक्षा साथी',
  nav: {
    home: 'होम',
    loan: 'कर्ज लेंस',
    scam: 'फसवणूक रक्षक',
    ledger: 'व्हॉइस खाते',
    schemes: 'योजना',
  },
  greetingPrefix: 'नमस्कार',
  privacyBadge: 'प्रायव्हसी शील्ड सक्रिय: AI कडे पाठवण्यापूर्वी वैयक्तिक क्रमांक लपवले जातात.',
  tapToSpeak: 'बोलण्यासाठी दाबा',
  listening: 'ऐकत आहे… स्पष्ट बोला',
  stopListening: 'थांबा',
  voiceHint: 'कर्ज तपासा, संशयास्पद मेसेज ओळखा, हिशोब लिहा किंवा योजना शोधा.',
  trustButton: 'सुरक्षा आणि गोपनीयता',
  signOut: 'बाहेर पडा',
  signInGoogle: 'Google ने साइन इन करा',
  tryDemo: 'डेमो मोड वापरा (खात्याशिवाय)',
  errorMicDenied: 'मायक्रोफोन परवानगी नाही. तुम्ही टाइप करू शकता किंवा नमुना निवडा.',
  listenAnswer: 'ऐका',
  viewBreakdown: 'पडताळलेले गणित पहा',
  hideBreakdown: 'गणित लपवा',
  escalateTitle: 'तज्ज्ञ / मानवी मदत घ्या',
  notifyFamily: 'कुटुंबाला सुरक्षित माहिती पाठवा',
  authorityNotice: 'केवळ मार्गदर्शनासाठी — OTP, UPI PIN किंवा CVV कोणालाही देऊ नका.',
};

const TA: UiCopy = {
  ...EN,
  nav: {
    home: 'முகப்பு',
    loan: 'கடன் சரிபார்ப்பு',
    scam: 'மோசடி காவலன்',
    ledger: 'குரல் கணக்கு',
    schemes: 'திட்டங்கள்',
  },
  greetingPrefix: 'வணக்கம்',
  privacyBadge: 'தனியுரிமை பாதுகாப்பு செயல்பாட்டில் உள்ளது: தனிப்பட்ட எண்கள் மறைக்கப்படுகின்றன.',
  tapToSpeak: 'பேச தட்டவும்',
  listening: 'கேட்கிறது… தெளிவாகப் பேசுங்கள்',
  stopListening: 'நிறுத்து',
  listenAnswer: 'குரலில் கேள்',
  escalateTitle: 'மனித உதவிக்குத் தொடர்பு கொள்ளவும்',
  notifyFamily: 'குடும்பத்திற்கு பாதுகாப்பாக பகிரவும்',
  viewBreakdown: 'சரிபார்க்கப்பட்ட கணக்கீடு',
  hideBreakdown: 'மறை',
};

const TE: UiCopy = {
  ...EN,
  nav: {
    home: 'హోమ్',
    loan: 'లోన్ లెన్స్',
    scam: 'స్కామ్ గార్డ్',
    ledger: 'వాయిస్ లెడ్జర్',
    schemes: 'పథకాలు',
  },
  greetingPrefix: 'నమస్కారం',
  privacyBadge: 'ప్రైవసీ షీల్డ్ యాక్టివ్: వ్యక్తిగత సంఖ్యలు AI కి ముందే దాచబడతాయి.',
  tapToSpeak: 'మాట్లాడటానికి నొక్కండి',
  listening: 'వింటోంది… స్పష్టంగా మాట్లాడండి',
  stopListening: 'ఆపండి',
  listenAnswer: 'వినండి',
  escalateTitle: 'నిపుణుల సహాయం పొందండి',
  notifyFamily: 'కుటుంబానికి సురక్షితంగా పంపండి',
};

const BN: UiCopy = {
  ...EN,
  nav: {
    home: 'হোম',
    loan: 'লোন লেন্স',
    scam: 'স্ক্যাম গার্ড',
    ledger: 'ভয়েস খাতা',
    schemes: 'প্রকল্প',
  },
  greetingPrefix: 'নমস্কার',
  privacyBadge: 'প্রাইভেসি শিল্ড সক্রিয়: AI প্রক্রিয়ার আগে ব্যক্তিগত নম্বর গোপন রাখা হয়।',
  tapToSpeak: 'বলতে ট্যাপ করুন',
  listening: 'শুনছি… পরিষ্কার করে বলুন',
  stopListening: 'থামুন',
  listenAnswer: 'শুনুন',
  escalateTitle: 'বিশেষজ্ঞের সাহায্য নিন',
  notifyFamily: 'পরিবারকে নিরাপদ সারাংশ পাঠান',
};

const KN: UiCopy = {
  ...EN,
  nav: {
    home: 'ಮುಖಪುಟ',
    loan: 'ಸಾಲ ತಪಾಸಣೆ',
    scam: 'ವಂಚನೆ ರಕ್ಷಕ',
    ledger: 'ಧ್ವನಿ ಖಾತೆ',
    schemes: 'ಯोजना',
  },
  greetingPrefix: 'ನಮಸ್ಕಾರ',
  privacyBadge: 'ಗೌಪ್ಯತಾ ಕವಚ ಸಕ್ರಿಯ: AI ಗೆ ಕಳುಹಿಸುವ ಮೊದಲು ವೈಯಕ್ತಿಕ ಸಂಖ್ಯೆಗಳನ್ನು ಮರೆಮಾಡಲಾಗುತ್ತದೆ.',
  tapToSpeak: 'ಮಾತನಾಡಲು ಒತ್ತಿ',
  listening: 'ಆಲಿಸುತ್ತಿದೆ… ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ',
  stopListening: 'ನಿಲ್ಲಿಸಿ',
  listenAnswer: 'ಕೇಳಿ',
  escalateTitle: 'ತಜ್ಞರ ಸಹಾಯ ಪಡೆಯಿರಿ',
  notifyFamily: 'ಕುಟುಂಬಕ್ಕೆ ಸುರಕ್ಷಿತ ಸಾರಾಂಶ ಕಳುಹಿಸಿ',
};

const HINGLISH: UiCopy = {
  ...EN,
  brandSubtitle: 'Aapka smart financial safety sathi',
  nav: {
    home: 'Home',
    loan: 'Loan Lens',
    scam: 'Scam Guard',
    ledger: 'Voice Khata',
    schemes: 'Schemes',
  },
  greetingPrefix: 'Namaste',
  privacyBadge: 'Privacy Shield Active: AI ko bhejne se pehle private IDs hide ho jaati hain.',
  tapToSpeak: 'Bolne ke liye Tap karein',
  listening: 'Sun rahe hain… clear bolein',
  stopListening: 'Rokein',
  voiceHint: 'Loan check karein, scam SMS dekhein, doodh/dukandar ka hisaab bolein ya schemes khojein.',
  trustButton: 'Trust & Safety',
  tryDemo: 'Demo Mode Try Karein (No Account)',
  errorMicDenied: 'Mic permission off hai. Aap text likh sakte hain ya sample try karein.',
  switchToText: 'Text me Likhein',
  listenAnswer: 'Bolkar Sunein',
  viewBreakdown: 'Verified Math Dekhein',
  hideBreakdown: 'Math Chhupayein',
  escalateTitle: 'Human Expert Help Lein',
  notifyFamily: 'Family ko Safe Summary Bhejein',
  authorityNotice: 'Sirf guidance ke liye — OTP, UPI PIN ya CVV kabhi share na karein.',
};

const DICT: Record<LanguageCode, UiCopy> = {
  en: EN,
  hi: HI,
  mr: MR,
  ta: TA,
  te: TE,
  bn: BN,
  kn: KN,
  hinglish: HINGLISH,
};

export function getCopy(lang: LanguageCode): UiCopy {
  return DICT[lang] || EN;
}
