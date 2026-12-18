import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '1mb' }));

const geminiApiKey = process.env.GEMINI_API_KEY;
const ai = geminiApiKey
  ? new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    })
  : null;

app.post('/api/ai/analyze', async (req, res) => {
  if (!ai) {
    res.status(503).json({
      error:
        'AI analysis is not configured on this server. Set GEMINI_API_KEY in server secrets to enable optional AI breakdowns.',
    });
    return;
  }

  const { title, description, desiredOutcome, constraints } = req.body ?? {};
  if (typeof title !== 'string' || !title.trim() || typeof description !== 'string' || !description.trim()) {
    res.status(400).json({ error: 'Provide a valid problem title and description.' });
    return;
  }

  try {
    const prompt = [
      `Problem: ${title.trim().slice(0, 240)}`,
      `Description: ${description.trim().slice(0, 2000)}`,
      typeof desiredOutcome === 'string' && desiredOutcome.trim()
        ? `Desired outcome: ${desiredOutcome.trim().slice(0, 600)}`
        : '',
      Array.isArray(constraints) && constraints.length > 0
        ? `Constraints: ${constraints.slice(0, 12).map((c) => String(c).slice(0, 200)).join('; ')}`
        : '',
    ]
      .filter(Boolean)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are a concise, practical everyday problem-solving analyst. Return structured JSON breaking the user problem into smaller components, missing questions to check, and realistic solution ideas.',
      input: prompt,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string' },
            suggestedComponents: { type: 'array', items: { type: 'string' } },
            missingQuestions: { type: 'array', items: { type: 'string' } },
            potentialSolutions: { type: 'array', items: { type: 'string' } },
          },
          required: [
            'summary',
            'suggestedComponents',
            'missingQuestions',
            'potentialSolutions',
          ],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'Empty response received from AI service.' });
      return;
    }
    const parsed = JSON.parse(raw);
    res.json(parsed);
  } catch (err) {
    console.error('AI analysis error:', err);
    res.status(502).json({
      error: 'Unable to complete AI analysis right now. Check server configuration or try again.',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LIFEPILOT server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
