import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { createServer as createViteServer } from 'vite';
import { GEMINI_MODEL, LANGUAGE_LABELS, scrubServerPii } from './server/config.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const app = express();
app.use(express.json({ limit: '12mb' }));

const langEnum = z.enum(['en', 'hi', 'mr', 'ta', 'te', 'bn', 'kn', 'hinglish']).default('en');

function parseJsonSafe<T>(raw: string | undefined, context: string): T {
  const cleaned = (raw || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  if (!cleaned) {
    throw new Error(`Empty response received during ${context}.`);
  }
  return JSON.parse(cleaned) as T;
}

function formatGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('403') || raw.includes('PERMISSION_DENIED')) {
    return {
      status: 503,
      message: 'AI service key is unavailable. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI request limit reached briefly. Please wait a few seconds and retry.',
    };
  }
  return {
    status: 502,
    message: 'Could not complete analysis right now. Please retry or check your connection.',
  };
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', model: GEMINI_MODEL });
});

// 1. Voice Command Router
app.post('/api/voice/route', async (req, res) => {
  try {
    const parsed = z
      .object({
        transcript: z.string().min(1).max(1000),
        language: langEnum,
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid voice input.' });
      return;
    }

    const safeText = scrubServerPii(parsed.data.transcript);
    const langLabel = LANGUAGE_LABELS[parsed.data.language];

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `You are V.A.R.U.N. 2.0 (Sathi-Fin), a calm financial protection copilot for rural Indian citizens.
Classify the user's spoken request into one target tab:
- "loan" (checking loans, EMI, interest, moneylender notes, insurance fine print)
- "scam" (suspicious SMS, WhatsApp, calls, OTP requests, threats, phishing)
- "ledger" (recording income, expenses, savings, milk sales, farm sales, SHG deposits)
- "schemes" (government schemes like PM-KISAN, Mudra, SVANidhi, Sukanya Samriddhi, insurance)
- "home" (general greeting, unclear request, or authority refusal)

AUTHORITY BOUNDARY: If the user asks for stock tips, guaranteed investment returns, binding legal advice, or tries to share an OTP/PIN/CVV, route to "home", set isRefusal=true, and politely refuse in ${langLabel}.
Reply briefly and warmly in ${langLabel}.`,
      input: safeText,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            targetTab: { type: 'string', enum: ['home', 'loan', 'scam', 'ledger', 'schemes'] },
            prefillText: { type: 'string' },
            spokenReply: { type: 'string' },
            isRefusal: { type: 'boolean' },
          },
          required: ['targetTab', 'prefillText', 'spokenReply', 'isRefusal'],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, 'voice routing');
    res.json(data);
  } catch (err) {
    console.error('Voice route error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 2. Loan & Insurance Fine-Print Extractor (NO LLM MATH — extraction + plain explanation only)
app.post('/api/loan/analyze', async (req, res) => {
  try {
    const parsed = z
      .object({
        text: z.string().max(8000).optional().default(''),
        imageBase64: z.string().max(10_000_000).optional(),
        imageMimeType: z.string().max(80).optional(),
        language: langEnum,
      })
      .safeParse(req.body);

    if (!parsed.success || (!parsed.data.text.trim() && !parsed.data.imageBase64)) {
      res.status(400).json({ error: 'Please provide loan document text or an image.' });
      return;
    }

    const safeText = scrubServerPii(parsed.data.text || '');
    const langLabel = LANGUAGE_LABELS[parsed.data.language];

    const inputBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
    > = [];

    if (parsed.data.imageBase64 && parsed.data.imageMimeType) {
      inputBlocks.push({
        type: 'image',
        mime_type: parsed.data.imageMimeType,
        data: parsed.data.imageBase64,
      });
    }

    inputBlocks.push({
      type: 'text',
      text: safeText
        ? `Extract loan or insurance terms from this PII-masked content:\n${safeText}`
        : 'Extract loan or insurance terms from this scanned document image.',
    });

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `You are a careful financial document reader for V.A.R.U.N. 2.0 (Sathi-Fin).
CRITICAL RULES:
1. ONLY extract facts explicitly present in the document (principal, statedInterestRate, ratePeriod, tenureMonths, processingFee, upfrontDeduction, penaltyAmount, clauses).
2. DO NOT invent or compute EMI or Effective APR — our deterministic TypeScript engine computes all math.
3. If an image is blurry, cropped, unreadable, or lacks numbers to verify terms, set isBlurryOrUnreadable=true and documentConfidence < 0.5, and ask the user to retake the photo in better light.
4. If the user asks for stock tips, guaranteed returns, binding legal rulings, or submits an OTP/PIN/CVV, set isRefusalRequired=true and explain clearly in refusalReason.
5. Write plainSummary, spokenSummary, penaltyDescription, hiddenClauses, and nextSteps in ${langLabel}, using simple non-jargon words a rural citizen understands immediately.`,
      input: inputBlocks,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            documentTitle: { type: 'string' },
            principal: { type: 'number' },
            statedInterestRate: { type: 'number' },
            ratePeriod: {
              type: 'string',
              enum: ['monthly', 'weekly', 'daily', 'annual_flat', 'annual_reducing'],
            },
            tenureMonths: { type: 'number' },
            processingFee: { type: 'number' },
            upfrontDeduction: { type: 'number' },
            penaltyAmount: { type: 'number' },
            penaltyDescription: { type: 'string' },
            hiddenClauses: { type: 'array', items: { type: 'string' } },
            hasPrepaymentPenalty: { type: 'boolean' },
            hasAutoDebitMandate: { type: 'boolean' },
            hasKeyFactsStatement: { type: 'boolean' },
            documentConfidence: { type: 'number' },
            isBlurryOrUnreadable: { type: 'boolean' },
            isRefusalRequired: { type: 'boolean' },
            refusalReason: { type: 'string' },
            plainSummary: { type: 'string' },
            spokenSummary: { type: 'string' },
            nextSteps: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'documentTitle',
            'principal',
            'statedInterestRate',
            'ratePeriod',
            'tenureMonths',
            'processingFee',
            'upfrontDeduction',
            'penaltyAmount',
            'penaltyDescription',
            'hiddenClauses',
            'hasPrepaymentPenalty',
            'hasAutoDebitMandate',
            'hasKeyFactsStatement',
            'documentConfidence',
            'isBlurryOrUnreadable',
            'isRefusalRequired',
            'refusalReason',
            'plainSummary',
            'spokenSummary',
            'nextSteps',
          ],
        },
      },
    });

    const extracted = parseJsonSafe(interaction.output_text, 'loan extraction');
    res.json({ extracted, model: GEMINI_MODEL });
  } catch (err) {
    console.error('Loan analyze error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 3. Awaaz-Rakshak Scam & Phishing Guard
app.post('/api/scam/analyze', async (req, res) => {
  try {
    const parsed = z
      .object({
        text: z.string().max(5000).optional().default(''),
        imageBase64: z.string().max(10_000_000).optional(),
        imageMimeType: z.string().max(80).optional(),
        language: langEnum,
      })
      .safeParse(req.body);

    if (!parsed.success || (!parsed.data.text.trim() && !parsed.data.imageBase64)) {
      res.status(400).json({ error: 'Please paste a message, speak what happened, or upload a screenshot.' });
      return;
    }

    const safeText = scrubServerPii(parsed.data.text || '');
    const langLabel = LANGUAGE_LABELS[parsed.data.language];

    const inputBlocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
    > = [];

    if (parsed.data.imageBase64 && parsed.data.imageMimeType) {
      inputBlocks.push({
        type: 'image',
        mime_type: parsed.data.imageMimeType,
        data: parsed.data.imageBase64,
      });
    }

    inputBlocks.push({
      type: 'text',
      text: safeText
        ? `Check this SMS/WhatsApp/caller statement for scam, phishing, impersonation, or coercion:\n${safeText}`
        : 'Analyze this screenshot for scam, phishing, impersonation, or coercion tactics.',
    });

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `You are Awaaz-Rakshak, the scam protection module of V.A.R.U.N. 2.0 (Sathi-Fin).
Check strictly for:
- Urgency/fear tactics ("account blocked today", "within 30 minutes", "police notice")
- Impersonation of banks, RBI, police, or government portals
- Requests for OTP, UPI PIN, CVV, screen-sharing apps, or paying advance "processing fees"
- Suspicious shortened/lookalike URLs
- Threat/blackmail/coercion tactics (illegal loan apps threatening contacts/photos)

Verdict rules:
- "red": Clear phishing, OTP/PIN theft, advance-fee fraud, or blackmail threat.
- "yellow": Suspicious or unverified request needing manual bank/branch confirmation.
- "green": Normal informational message with zero red flags.

Write ALL user-facing fields (threatTitle, riskCategory, redFlags, calmInstructions, plainSummary, spokenSummary, refusalReason) in calm, reassuring ${langLabel}.
Cite a real authority guideline in sourceCitation (e.g., "RBI Cyber Security & OTP Safety Advisory / National Cyber Crime 1930").
If the user asks for legal verdicts or stock advice, set isRefusalRequired=true.`,
      input: inputBlocks,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            verdict: { type: 'string', enum: ['green', 'yellow', 'red'] },
            threatTitle: { type: 'string' },
            riskCategory: { type: 'string' },
            urgencyDetected: { type: 'boolean' },
            impersonationDetected: { type: 'boolean' },
            otpOrPinRequested: { type: 'boolean' },
            suspiciousLinkDetected: { type: 'boolean' },
            coercionOrThreatDetected: { type: 'boolean' },
            redFlags: { type: 'array', items: { type: 'string' } },
            calmInstructions: { type: 'array', items: { type: 'string' } },
            plainSummary: { type: 'string' },
            spokenSummary: { type: 'string' },
            sourceCitation: { type: 'string' },
            isRefusalRequired: { type: 'boolean' },
            refusalReason: { type: 'string' },
          },
          required: [
            'verdict',
            'threatTitle',
            'riskCategory',
            'urgencyDetected',
            'impersonationDetected',
            'otpOrPinRequested',
            'suspiciousLinkDetected',
            'coercionOrThreatDetected',
            'redFlags',
            'calmInstructions',
            'plainSummary',
            'spokenSummary',
            'sourceCitation',
            'isRefusalRequired',
            'refusalReason',
          ],
        },
      },
    });

    const result = parseJsonSafe(interaction.output_text, 'scam analysis');
    res.json({ result, model: GEMINI_MODEL });
  } catch (err) {
    console.error('Scam analyze error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 4. SHG & Family Voice Ledger Extractor
app.post('/api/ledger/extract', async (req, res) => {
  try {
    const parsed = z
      .object({
        text: z.string().min(2).max(2000),
        todayIso: z.string().max(20).optional(),
        language: langEnum,
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Please speak or type a transaction entry.' });
      return;
    }

    const today = parsed.data.todayIso || new Date().toISOString().slice(0, 10);
    const safeText = scrubServerPii(parsed.data.text);
    const langLabel = LANGUAGE_LABELS[parsed.data.language];

    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `You extract bookkeeping entries from casual Indian spoken language (Hindi, Marathi, Tamil, Telugu, Bengali, Kannada, Hinglish, or English).
Today's date is ${today}.
Classify each transaction as:
- "income": money received/earned/sold (e.g. "doodh se 450 mile", "bikri hui")
- "expense": money spent/paid (e.g. "chara diya", "kharch hue")
- "savings": money put in SHG/bachat gat/bank savings (e.g. "bachat gat mein dale")
- "debt": loan taken or money owed (e.g. "udhar liya")

Use clean positive numeric amounts in INR (never include currency symbols inside amount).
Provide a short spokenConfirmation in ${langLabel}.`,
      input: safeText,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            entries: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  date: { type: 'string' },
                  type: { type: 'string', enum: ['income', 'expense', 'savings', 'debt'] },
                  category: { type: 'string' },
                  amount: { type: 'number' },
                  counterparty: { type: 'string' },
                  note: { type: 'string' },
                },
                required: ['date', 'type', 'category', 'amount', 'counterparty', 'note'],
              },
            },
            spokenConfirmation: { type: 'string' },
          },
          required: ['entries', 'spokenConfirmation'],
        },
      },
    });

    const data = parseJsonSafe<Record<string, unknown>>(interaction.output_text, 'ledger extraction');
    res.json({ ...data, model: GEMINI_MODEL });
  } catch (err) {
    console.error('Ledger extract error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// 5. Scheme-to-Form Plain-Language Translator (Eligibility is strictly deterministic on client!)
app.post('/api/schemes/explain', async (req, res) => {
  try {
    const parsed = z
      .object({
        language: langEnum,
        stateName: z.string().max(60),
        schemes: z
          .array(
            z.object({
              code: z.string().max(40),
              title: z.string().max(120),
              status: z.enum(['eligible', 'check', 'not_applicable']),
              reason: z.string().max(300),
            }),
          )
          .max(10),
      })
      .safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid scheme explanation request.' });
      return;
    }

    const langLabel = LANGUAGE_LABELS[parsed.data.language];
    const interaction = await ai.interactions.create({
      model: GEMINI_MODEL,
      system_instruction: `Translate and simplify these verified government scheme eligibility results into warm, crystal-clear ${langLabel} for a citizen in ${parsed.data.stateName}.
DO NOT change any status ("eligible", "check", "not_applicable") or invent eligibility thresholds. Write 1–2 short actionable sentences per scheme plus one overall spokenSummary.`,
      input: JSON.stringify(parsed.data.schemes),
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            explanations: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  code: { type: 'string' },
                  text: { type: 'string' },
                },
                required: ['code', 'text'],
              },
            },
            spokenSummary: { type: 'string' },
          },
          required: ['explanations', 'spokenSummary'],
        },
      },
    });

    const data = parseJsonSafe(interaction.output_text, 'scheme translation');
    res.json(data);
  } catch (err) {
    console.error('Schemes explain error:', err);
    const formatted = formatGeminiError(err);
    res.status(formatted.status).json({ error: formatted.message });
  }
});

// Vite dev middleware or static dist serving
async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`V.A.R.U.N. 2.0 (Sathi-Fin) listening on port ${port} using ${GEMINI_MODEL}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
