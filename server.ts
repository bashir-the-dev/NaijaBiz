import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
const DEFAULT_OPENROUTER_MODEL = 'openrouter/free';
const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);
const ALLOWED_AUDIO_MIMES: Record<string, string> = {
  'audio/wav': 'wav',
  'audio/wave': 'wav',
  'audio/x-wav': 'wav',
  'audio/webm': 'webm',
  'audio/mp3': 'mp3',
  'audio/mpeg': 'mp3',
  'audio/ogg': 'ogg',
  'audio/mp4': 'm4a',
  'audio/m4a': 'm4a',
  'audio/aac': 'aac',
};
const ALLOWED_DRAFT_TYPES = new Set(['none', 'sale', 'expense', 'restock', 'invoice']);
const ALLOWED_PAYMENT_METHODS = new Set(['Cash', 'Bank Transfer', 'POS Card']);

let cachedAudioAi: GoogleGenAI | null = null;
function getAudioAiClient(apiKey: string): GoogleGenAI {
  if (!cachedAudioAi) {
    cachedAudioAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
  }
  return cachedAudioAi;
}

function getOpenRouterKey(): string {
  return process.env.OPENROUTER_API_KEY?.trim() || '';
}

function getGeminiKey(): string {
  return process.env.GEMINI_API_KEY?.trim() || '';
}

function getOpenRouterModel(): string {
  return process.env.OPENROUTER_MODEL?.trim() || DEFAULT_OPENROUTER_MODEL;
}

const ASSISTANT_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    reply: {
      type: 'string',
      description:
        'Warm, concise, helpful reply to the shop owner in their requested language (English, Nigerian Pidgin, or a natural mix). Never claim a record has already been saved when a draft is included; ask the user to confirm first.',
    },
    toolSummary: {
      type: 'string',
      description:
        'Short factual label summarizing what was done, e.g. "Queried today\'s confirmed ledger", "Prepared sales record for confirmation", or "Scanned uploaded receipt".',
    },
    draft: {
      type: 'object',
      properties: {
        type: {
          type: 'string',
          enum: ['none', 'sale', 'expense', 'restock', 'invoice'],
        },
        title: { type: 'string' },
        productName: { type: 'string' },
        quantity: { type: 'number' },
        unit: { type: 'string' },
        unitPrice: { type: 'number' },
        total: { type: 'number' },
        paymentMethod: {
          type: 'string',
          enum: ['Cash', 'Bank Transfer', 'POS Card'],
        },
        category: { type: 'string' },
        description: { type: 'string' },
        customerName: { type: 'string' },
        discount: { type: 'number' },
      },
      required: ['type'],
    },
  },
  required: ['reply', 'toolSummary', 'draft'],
};

const INSIGHTS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    observations: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          body: { type: 'string' },
        },
        required: ['title', 'body'],
      },
    },
  },
  required: ['observations'],
};

function sanitizeString(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function toFiniteNumber(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim()) {
    const cleaned = value.replace(/[₦,\s]/g, '');
    const parsed = Number(cleaned);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function extractJsonObject(rawText: string): Record<string, unknown> | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const withoutFence = trimmed
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();

  try {
    const parsed = JSON.parse(withoutFence);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Fall through to balanced-brace extraction.
  }

  const firstBrace = withoutFence.indexOf('{');
  const lastBrace = withoutFence.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    try {
      const candidate = withoutFence.slice(firstBrace, lastBrace + 1);
      const parsed = JSON.parse(candidate);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>;
      }
    } catch {
      return null;
    }
  }

  return null;
}

function normalizeDraft(rawDraft: unknown): Record<string, unknown> | null {
  if (!rawDraft || typeof rawDraft !== 'object') return null;
  const d = rawDraft as Record<string, unknown>;
  const type = sanitizeString(d.type, 20).toLowerCase();
  if (!type || type === 'none' || !ALLOWED_DRAFT_TYPES.has(type)) {
    return null;
  }

  const rawPayment = sanitizeString(d.paymentMethod, 30);
  const paymentMethod = ALLOWED_PAYMENT_METHODS.has(rawPayment) ? rawPayment : 'Cash';

  return {
    type,
    title: sanitizeString(d.title, 120) || undefined,
    productName: sanitizeString(d.productName, 120) || undefined,
    quantity: toFiniteNumber(d.quantity),
    unit: sanitizeString(d.unit, 40) || undefined,
    unitPrice: toFiniteNumber(d.unitPrice),
    total: toFiniteNumber(d.total),
    paymentMethod,
    category: sanitizeString(d.category, 60) || undefined,
    description: sanitizeString(d.description, 240) || undefined,
    customerName: sanitizeString(d.customerName, 120) || undefined,
    discount: toFiniteNumber(d.discount),
  };
}

function getFriendlyApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();

  if (
    lower.includes('401') ||
    lower.includes('unauthorized') ||
    lower.includes('invalid_api_key') ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('missing api key') ||
    (!getOpenRouterKey() && !getGeminiKey())
  ) {
    return {
      status: 400,
      message:
        'Please check that OPENROUTER_API_KEY (or GEMINI_API_KEY) is valid and configured in your environment secrets.',
    };
  }
  if (lower.includes('402') || lower.includes('insufficient credits') || lower.includes('payment required')) {
    return {
      status: 402,
      message:
        'OpenRouter returned a credit limit error for this model. Add credits or set OPENROUTER_MODEL=openrouter/free.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota') || lower.includes('rate limit')) {
    return {
      status: 429,
      message: 'The AI service reached its rate limit. Please wait a moment and try again.',
    };
  }
  if (lower.includes('timeout') || lower.includes('aborted')) {
    return {
      status: 504,
      message: 'The AI request timed out. Please try again.',
    };
  }
  return {
    status: 500,
    message: `AI request failed: ${raw.slice(0, 220)}`,
  };
}

type OpenRouterContentPart =
  | { type: 'text'; text: string }
  | { type: 'image_url'; image_url: { url: string } }
  | { type: 'input_audio'; input_audio: { data: string; format: string } };

type OpenRouterMessage = {
  role: 'system' | 'user' | 'assistant';
  content: string | OpenRouterContentPart[];
};

async function callOpenRouter(
  messages: OpenRouterMessage[],
  options?: { modelOverride?: string; json?: boolean }
): Promise<string> {
  const apiKey = getOpenRouterKey();
  const model = options?.modelOverride || getOpenRouterModel();
  const requestJson = options?.json !== false;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    'HTTP-Referer': process.env.APP_URL?.trim() || 'https://naijabiz-ai.app',
    'X-Title': 'NaijaBiz AI',
  };

  const sendRequest = async (useJsonFormat: boolean) => {
    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: 0.2,
    };
    if (useJsonFormat) {
      body.response_format = { type: 'json_object' };
    }

    const res = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(45000),
    });

    const textBody = await res.text();
    let jsonBody: Record<string, unknown> | null = null;
    try {
      jsonBody = JSON.parse(textBody) as Record<string, unknown>;
    } catch {
      jsonBody = null;
    }

    if (!res.ok) {
      const apiErr =
        (jsonBody?.error as { message?: string } | undefined)?.message ||
        textBody.slice(0, 220) ||
        `HTTP ${res.status}`;
      const err = new Error(`${res.status}: ${apiErr}`);
      (err as Error & { statusCode?: number }).statusCode = res.status;
      throw err;
    }

    const choices = jsonBody?.choices as
      | Array<{ message?: { content?: string | Array<{ text?: string }> } }>
      | undefined;
    const content = choices?.[0]?.message?.content;
    if (typeof content === 'string') {
      return content.trim();
    }
    if (Array.isArray(content)) {
      return content
        .map((part) => (typeof part?.text === 'string' ? part.text : ''))
        .join('')
        .trim();
    }
    return '';
  };

  try {
    return await sendRequest(requestJson);
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    const statusCode = (err as Error & { statusCode?: number }).statusCode;
    if (
      requestJson &&
      (statusCode === 400 ||
        statusCode === 422 ||
        msg.includes('response_format') ||
        msg.includes('json_object'))
    ) {
      return await sendRequest(false);
    }
    throw err;
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    const hasOpenRouter = Boolean(getOpenRouterKey());
    const hasGemini = Boolean(getGeminiKey());
    res.json({
      ok: true,
      hasKey: hasOpenRouter || hasGemini,
      provider: hasOpenRouter ? 'openrouter' : hasGemini ? 'gemini' : 'none',
    });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const { message, language, storeContext, history, image } = req.body ?? {};
      const userMessage = sanitizeString(message, 2000);
      const validImage =
        image &&
        typeof image.data === 'string' &&
        typeof image.mimeType === 'string' &&
        ALLOWED_IMAGE_MIMES.has(image.mimeType.trim().toLowerCase())
          ? {
              mimeType: image.mimeType.trim().toLowerCase(),
              cleanBase64: image.data.replace(/^data:[^;]+;base64,/, '').trim(),
            }
          : null;

      if (!userMessage && !validImage?.cleanBase64) {
        res.status(400).json({ error: 'Please enter a message or attach a valid receipt image (PNG/JPEG/WebP).' });
        return;
      }

      const openRouterKey = getOpenRouterKey();
      const geminiKey = getGeminiKey();
      if (!openRouterKey && !geminiKey) {
        res.status(503).json({
          error:
            'AI API key is not configured. Please add OPENROUTER_API_KEY (or GEMINI_API_KEY) to your environment variables.',
        });
        return;
      }

      const langMode = sanitizeString(language, 40) || 'EN + Pidgin';
      const contextJson = JSON.stringify(storeContext ?? {}).slice(0, 12000);
      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) => ({
              role: (h?.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
              text: sanitizeString(h?.text, 500),
            }))
            .filter((h) => h.text.length > 0)
        : [];

      const systemInstruction = `You are NaijaBiz AI, a warm, trustworthy, practical retail business assistant built for Nigerian provision stores and mini-marts (using Nigerian Naira ₦).
Your motto: "Your business. Your assistant. Your control."

Language preference: "${langMode}".
- If "Pidgin": reply in friendly, natural, clear Nigerian Pidgin.
- If "English": reply in clear, friendly Nigerian business English.
- If "EN + Pidgin": mirror the user's style (if they write Pidgin, respond warmly in light Pidgin/English mix; if English, respond in crisp English).

Human-in-the-loop rule (CRITICAL):
- Whenever the user wants to record a sale, add/log an expense, restock inventory, or create an invoice — OR attaches a receipt/note image — populate the "draft" object with accurate extracted numbers and set draft.type to "sale", "expense", "restock", or "invoice".
- NEVER claim the record is already saved or updated in the ledger. Tell the user to review the prepared draft card and tap Confirm Transaction.
- Whenever the user is asking a question (e.g. "How much did I sell today?", "Which products are running low?", "Show me my best-selling products"), calculate the answer strictly from the Live Store Snapshot provided below, set draft.type to "none", and cite exact Naira figures and quantities.

Defaults when filling drafts:
- Match product names and unit prices from the Live Store Snapshot when possible.
- If the user omits paymentMethod for a sale, default to "Cash".
- If the user gives a total without unitPrice, compute unitPrice = total / quantity. If unitPrice and quantity are given, compute total = quantity * unitPrice.
- For expenses, map category to one of: "Transportation", "Electricity", "Rent", "Staff salaries", "Restocking", "Maintenance", or "Other".
- Keep replies concise (1–3 sentences).

Return ONLY a valid JSON object matching this exact structure (no markdown fences):
{
  "reply": string,
  "toolSummary": string,
  "draft": {
    "type": "none" | "sale" | "expense" | "restock" | "invoice",
    "title"?: string,
    "productName"?: string,
    "quantity"?: number,
    "unit"?: string,
    "unitPrice"?: number,
    "total"?: number,
    "paymentMethod"?: "Cash" | "Bank Transfer" | "POS Card",
    "category"?: string,
    "description"?: string,
    "customerName"?: string,
    "discount"?: number
  }
}

Live Store Snapshot:
${contextJson}`;

      const promptText =
        userMessage ||
        'Please extract the transaction or expense details from this receipt image and prepare a draft card.';

      let rawText = '';

      if (openRouterKey) {
        const messages: OpenRouterMessage[] = [
          { role: 'system', content: systemInstruction },
          ...recentHistory.map((h) => ({ role: h.role, content: h.text })),
        ];

        if (validImage && validImage.cleanBase64.length > 0) {
          messages.push({
            role: 'user',
            content: [
              { type: 'text', text: promptText },
              {
                type: 'image_url',
                image_url: {
                  url: `data:${validImage.mimeType};base64,${validImage.cleanBase64}`,
                },
              },
            ],
          });
        } else {
          messages.push({ role: 'user', content: promptText });
        }

        rawText = await callOpenRouter(messages);
      } else {
        const ai = new GoogleGenAI({
          apiKey: geminiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });
        const historyTranscript =
          recentHistory
            .map((h) => `${h.role === 'user' ? 'User' : 'Assistant'}: ${h.text}`)
            .join('\n') || '(Start of conversation)';

        const inputContent: Array<Record<string, unknown>> = [];
        if (validImage && validImage.cleanBase64.length > 0) {
          inputContent.push({
            type: 'image',
            mime_type: validImage.mimeType,
            data: validImage.cleanBase64,
          });
        }
        inputContent.push({ type: 'text', text: promptText });

        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: inputContent.length === 1 ? (inputContent[0].text as string) : (inputContent as never),
          system_instruction: `${systemInstruction}\n\nRecent Conversation:\n${historyTranscript}`,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: ASSISTANT_RESPONSE_SCHEMA,
          },
          store: false,
        });
        rawText = interaction.output_text?.trim() || '';
      }

      if (!rawText) {
        res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
        return;
      }

      const parsed = extractJsonObject(rawText);
      if (!parsed) {
        res.json({
          reply: sanitizeString(rawText, 2000) || 'I checked your store records.',
          toolSummary: 'Responded',
          draft: null,
        });
        return;
      }

      res.json({
        reply: sanitizeString(parsed.reply, 2000) || 'I checked your store records.',
        toolSummary: sanitizeString(parsed.toolSummary, 160) || 'Completed',
        draft: normalizeDraft(parsed.draft),
      });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/transcribe', async (req, res) => {
    try {
      const { audio, language } = req.body ?? {};
      const rawMime = typeof audio?.mimeType === 'string' ? audio.mimeType.split(';')[0].trim().toLowerCase() : '';
      const audioFormat = ALLOWED_AUDIO_MIMES[rawMime];
      const cleanBase64 =
        typeof audio?.data === 'string'
          ? audio.data.replace(/^data:[^;]+;base64,/, '').trim()
          : '';

      if (!audioFormat || !cleanBase64) {
        res.status(400).json({ error: 'Invalid or empty audio recording.' });
        return;
      }

      const openRouterKey = getOpenRouterKey();
      const geminiKey = getGeminiKey();
      if (!openRouterKey && !geminiKey) {
        res.status(503).json({
          error:
            'AI API key is not configured. Please add OPENROUTER_API_KEY (or GEMINI_API_KEY) to use voice transcription.',
        });
        return;
      }

      const langHint = sanitizeString(language, 40) || 'EN + Pidgin';
      const prompt = `Transcribe this short retail shop owner voice note accurately as plain text (language preference: ${langHint}, may mix English, Nigerian Pidgin, product names like Indomie/Peak Milk, and Nigerian Naira amounts). Return ONLY the exact spoken words with no commentary or quotes.`;

      let transcript = '';

      if (openRouterKey) {
        const audioModel =
          process.env.OPENROUTER_AUDIO_MODEL?.trim() || getOpenRouterModel();
        try {
          transcript = await callOpenRouter(
            [
              {
                role: 'user',
                content: [
                  { type: 'text', text: prompt },
                  {
                    type: 'input_audio',
                    input_audio: {
                      data: cleanBase64,
                      format: audioFormat,
                    },
                  },
                ],
              },
            ],
            { modelOverride: audioModel, json: false }
          );
        } catch (orErr) {
          if (geminiKey) {
            const audioAi = getAudioAiClient(geminiKey);
            const interaction = await audioAi.interactions.create({
              model: 'gemini-3.5-transcribe',
              input: [
                { type: 'audio', data: cleanBase64, mime_type: rawMime },
                { type: 'text', text: prompt },
              ],
              store: false,
            });
            transcript = interaction.output_text?.trim() || '';
          } else {
            throw orErr;
          }
        }
      } else if (geminiKey) {
        const audioAi = getAudioAiClient(geminiKey);
        const interaction = await audioAi.interactions.create({
          model: 'gemini-3.5-transcribe',
          input: [
            { type: 'audio', data: cleanBase64, mime_type: rawMime },
            { type: 'text', text: prompt },
          ],
          store: false,
        });
        transcript = interaction.output_text?.trim() || '';
      }

      const cleaned = sanitizeString(transcript.replace(/^["']|["']$/g, ''), 1500);
      if (!cleaned) {
        res.status(422).json({ error: 'No clear speech was detected in that recording. Try speaking closer to your mic.' });
        return;
      }

      res.json({ text: cleaned });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/insights', async (req, res) => {
    try {
      const { storeContext, period } = req.body ?? {};
      const openRouterKey = getOpenRouterKey();
      const geminiKey = getGeminiKey();

      if (!openRouterKey && !geminiKey) {
        res.status(503).json({
          error: 'AI API key is not configured. Add OPENROUTER_API_KEY (or GEMINI_API_KEY) in environment variables.',
        });
        return;
      }

      const contextJson = JSON.stringify(storeContext ?? {}).slice(0, 10000);
      const periodLabel = sanitizeString(period, 40) || 'December 2026';
      const systemText =
        'You are a practical retail business analyst for Nigerian SMEs. Produce concise, grounded observations explicitly framed as estimates from recorded data. No hype or jargon. Return ONLY valid JSON matching { "observations": [{ "title": string, "body": string }] } with exactly 3 observations.';
      const prompt = `Analyze this Nigerian retail store's live data for the period "${periodLabel}" and return exactly 3 crisp, actionable observations with concrete Naira figures or product names.\n\nStore Data:\n${contextJson}`;

      let rawText = '';
      if (openRouterKey) {
        rawText = await callOpenRouter([
          { role: 'system', content: systemText },
          { role: 'user', content: prompt },
        ]);
      } else {
        const ai = new GoogleGenAI({
          apiKey: geminiKey,
          httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
        });
        const interaction = await ai.interactions.create({
          model: 'gemini-helium',
          input: prompt,
          system_instruction: systemText,
          generation_config: { thinking_level: 'low' },
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: INSIGHTS_RESPONSE_SCHEMA,
          },
          store: false,
        });
        rawText = interaction.output_text?.trim() || '';
      }

      if (!rawText) {
        res.status(502).json({ error: 'No insights returned.' });
        return;
      }

      const parsed = extractJsonObject(rawText);
      const observations = Array.isArray(parsed?.observations)
        ? parsed.observations
            .slice(0, 3)
            .map((item) => {
              const obs = item as { title?: unknown; body?: unknown };
              return {
                title: sanitizeString(obs?.title, 120),
                body: sanitizeString(obs?.body, 400),
              };
            })
            .filter((o) => o.title && o.body)
        : [];

      if (observations.length === 0) {
        res.status(502).json({ error: 'Could not parse AI observations. Please try again.' });
        return;
      }

      res.json({ observations });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output missing. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`NaijaBiz AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
