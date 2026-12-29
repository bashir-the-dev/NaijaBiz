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

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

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

function getFriendlyApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  const lower = raw.toLowerCase();
  if (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('missing api key') ||
    !process.env.GEMINI_API_KEY
  ) {
    return {
      status: 400,
      message:
        'Please check that GEMINI_API_KEY is configured in Settings > Secrets to use live AI responses.',
    };
  }
  if (lower.includes('resource_exhausted') || lower.includes('429') || lower.includes('quota')) {
    return {
      status: 429,
      message:
        'The AI service reached its rate limit. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: `AI request failed: ${raw.slice(0, 220)}`,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/chat', async (req, res) => {
    try {
      const { message, language, storeContext, history, image } = req.body ?? {};
      const userMessage = sanitizeString(message, 2000);

      if (!userMessage && !image?.data) {
        res.status(400).json({ error: 'Please enter a message or attach a receipt image.' });
        return;
      }

      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error:
            'GEMINI_API_KEY is not configured. Please add your key in Settings > Secrets to chat with NaijaBiz AI.',
        });
        return;
      }

      const langMode = sanitizeString(language, 40) || 'EN + Pidgin';
      const contextJson = JSON.stringify(storeContext ?? {}).slice(0, 12000);
      const recentHistory = Array.isArray(history)
        ? history
            .slice(-6)
            .map((h: { role?: string; text?: string }) => ({
              role: h?.role === 'user' ? 'User' : 'Assistant',
              text: sanitizeString(h?.text, 500),
            }))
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

Live Store Snapshot:
${contextJson}

Recent Conversation:
${recentHistory.map((h) => `${h.role}: ${h.text}`).join('\n') || '(Start of conversation)'}`;

      const inputContent: Array<Record<string, unknown>> = [];
      if (image && typeof image.data === 'string' && typeof image.mimeType === 'string') {
        const cleanBase64 = image.data.replace(/^data:[^;]+;base64,/, '');
        if (cleanBase64.length > 0) {
          inputContent.push({
            type: 'image',
            mime_type: image.mimeType,
            data: cleanBase64,
          });
        }
      }
      inputContent.push({
        type: 'text',
        text: userMessage || 'Please extract the transaction or expense details from this receipt image and prepare a draft card.',
      });

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputContent.length === 1 ? (inputContent[0].text as string) : (inputContent as never),
        system_instruction: systemInstruction,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: ASSISTANT_RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
        return;
      }

      const parsed = JSON.parse(rawText);
      res.json({
        reply: sanitizeString(parsed.reply, 2000) || 'I checked your store records.',
        toolSummary: sanitizeString(parsed.toolSummary, 160) || 'Completed',
        draft: parsed.draft && parsed.draft.type !== 'none' ? parsed.draft : null,
      });
    } catch (err) {
      const { status, message } = getFriendlyApiError(err);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/insights', async (req, res) => {
    try {
      const { storeContext, period } = req.body ?? {};
      if (!process.env.GEMINI_API_KEY) {
        res.status(503).json({
          error: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
        });
        return;
      }

      const contextJson = JSON.stringify(storeContext ?? {}).slice(0, 10000);
      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        input: `Analyze this Nigerian retail store's live data for the period "${sanitizeString(period, 40) || 'December 2026'}" and return exactly 3 crisp, actionable observations with concrete Naira figures or product names.\n\nStore Data:\n${contextJson}`,
        system_instruction:
          'You are a practical retail business analyst for Nigerian SMEs. Produce concise, grounded observations explicitly framed as estimates from recorded data. No hype or jargon.',
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: INSIGHTS_RESPONSE_SCHEMA,
        },
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        res.status(502).json({ error: 'No insights returned.' });
        return;
      }
      const parsed = JSON.parse(rawText);
      res.json({
        observations: Array.isArray(parsed.observations) ? parsed.observations.slice(0, 3) : [],
      });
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
