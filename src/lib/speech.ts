import { LANGUAGES } from '../config/appConfig';
import type { LanguageCode } from '../types/app';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionErrorEventLike {
  error: string;
}
interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechCtor = new () => SpeechRecognitionInstance;

export function getSpeechLocale(lang: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === lang)?.speechLocale || 'en-IN';
}

export function getTtsLocale(lang: LanguageCode): string {
  return LANGUAGES.find((l) => l.code === lang)?.ttsLocale || 'en-IN';
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startVoiceCapture(
  lang: LanguageCode,
  callbacks: {
    onResult: (transcript: string) => void;
    onError: (reason: 'denied' | 'unsupported' | 'failed') => void;
    onEnd: () => void;
  },
): (() => void) | null {
  if (typeof window === 'undefined') {
    callbacks.onError('unsupported');
    return null;
  }

  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) {
    callbacks.onError('unsupported');
    return null;
  }

  try {
    const recognition = new Ctor();
    recognition.lang = getSpeechLocale(lang);
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const text = event.results?.[0]?.[0]?.transcript || '';
      if (text.trim()) {
        callbacks.onResult(text.trim());
      } else {
        callbacks.onError('failed');
      }
    };

    recognition.onerror = (event) => {
      if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
        callbacks.onError('denied');
      } else {
        callbacks.onError('failed');
      }
    };

    recognition.onend = () => {
      callbacks.onEnd();
    };

    recognition.start();
    return () => {
      try {
        recognition.stop();
      } catch {
        // Ignore stop race
      }
    };
  } catch {
    callbacks.onError('failed');
    return null;
  }
}

export function speakText(text: string, lang: LanguageCode, onDone?: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const targetLocale = getTtsLocale(lang);
  utterance.lang = targetLocale;
  utterance.rate = 0.96;

  const voices = window.speechSynthesis.getVoices();
  const match =
    voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(targetLocale.slice(0, 2).toLowerCase()));
  if (match) utterance.voice = match;

  utterance.onend = () => onDone?.();
  utterance.onerror = () => onDone?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
