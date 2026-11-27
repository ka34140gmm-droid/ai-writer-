import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type, ThinkingLevel } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PRIMARY_MODEL = "gemini-4-hydrogen";
const FALLBACK_MODEL = "gemini-3.1-flash-lite";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured. Please check Settings > Secrets.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function isTransientOrDemandError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes("503") ||
    msg.includes("500") ||
    msg.includes("502") ||
    msg.includes("429") ||
    msg.includes("unavailable") ||
    msg.includes("high demand") ||
    msg.includes("overloaded") ||
    msg.includes("resource_exhausted") ||
    msg.includes("timeout")
  );
}

async function generateWithFallback(
  ai: GoogleGenAI,
  params: {
    contents: string;
    systemInstruction: string;
    responseSchema: Record<string, unknown>;
  }
) {
  const modelsToTry = [PRIMARY_MODEL, FALLBACK_MODEL];
  let lastError: unknown;

  for (const model of modelsToTry) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const config: Record<string, unknown> = {
          systemInstruction: params.systemInstruction,
          responseMimeType: "application/json",
          responseSchema: params.responseSchema,
        };
        if (model === PRIMARY_MODEL) {
          config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
        }
        return await ai.models.generateContent({
          model,
          contents: params.contents,
          config,
        });
      } catch (err: unknown) {
        lastError = err;
        if (!isTransientOrDemandError(err)) {
          throw err;
        }
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 600));
        }
      }
    }
  }

  throw lastError;
}

function extractReadableErrorMessage(raw: string): string {
  const trimmed = raw.trim();
  // Try parsing JSON error bodies returned by Google GenAI SDK
  const jsonStart = trimmed.indexOf("{");
  if (jsonStart !== -1) {
    try {
      const parsed = JSON.parse(trimmed.slice(jsonStart)) as {
        error?: { message?: string };
        message?: string;
      };
      const inner = parsed?.error?.message || parsed?.message;
      if (inner && typeof inner === "string") {
        return inner;
      }
    } catch {
      // Fall through to cleanup
    }
  }
  return trimmed;
}

function formatApiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : "Failed to process AI request.";
  const readable = extractReadableErrorMessage(raw);
  const lower = readable.toLowerCase();

  if (raw.includes("GEMINI_API_KEY")) {
    return { status: 500, message: readable };
  }
  if (raw.includes("403") || raw.includes("PERMISSION_DENIED") || raw.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message: "API key permission error. Please verify your Gemini API key in Settings > Secrets.",
    };
  }
  if (
    raw.includes("503") ||
    lower.includes("unavailable") ||
    lower.includes("high demand") ||
    lower.includes("overloaded")
  ) {
    return {
      status: 503,
      message:
        "The AI service is temporarily busy due to high demand. Please click Try Again in a moment.",
    };
  }
  if (raw.includes("429") || raw.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "Rate limit reached. Please wait a moment and try again.",
    };
  }
  return { status: 500, message: readable };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/health", (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post("/api/email/generate", async (req: Request, res: Response) => {
    try {
      const {
        recipientType = "Colleague",
        recipientName = "",
        senderName = "",
        purpose = "Follow Up",
        tone = "Professional",
        length = "Medium",
        quickPoints = [],
        extraNote = "",
      } = req.body ?? {};

      const safeRecipientType = String(recipientType).slice(0, 80);
      const safeRecipientName = String(recipientName).trim().slice(0, 120);
      const safeSenderName = String(senderName).trim().slice(0, 120);
      const safePurpose = String(purpose).slice(0, 120);
      const safeTone = String(tone).slice(0, 60);
      const safeLength = String(length).slice(0, 40);
      const safePoints = Array.isArray(quickPoints)
        ? quickPoints.slice(0, 10).map((p) => String(p).slice(0, 140))
        : [];
      const safeExtraNote = String(extraNote).trim().slice(0, 1000);

      const lengthGuidance =
        safeLength === "Short"
          ? "Keep it brief and crisp (2-3 short paragraphs, around 60-90 words)."
          : safeLength === "Detailed"
            ? "Make it thorough and well-structured (3-5 clear paragraphs, around 150-220 words)."
            : "Keep it balanced and easy to scan (2-4 paragraphs, around 90-140 words).";

      const prompt = [
        `Write a complete, ready-to-send email based strictly on these user selections:`,
        `- Recipient relationship: ${safeRecipientType}`,
        safeRecipientName ? `- Recipient name: ${safeRecipientName}` : `- Recipient name: Not provided (use [Recipient Name] placeholder)`,
        safeSenderName ? `- Sender name: ${safeSenderName}` : `- Sender name: Not provided (use [Your Name] placeholder)`,
        `- Email purpose: ${safePurpose}`,
        `- Tone: ${safeTone}`,
        `- Length: ${safeLength} (${lengthGuidance})`,
        safePoints.length > 0 ? `- Key points to include: ${safePoints.join("; ")}` : `- Key points: Infer the most natural, helpful points for this purpose.`,
        safeExtraNote ? `- Additional user note: ${safeExtraNote}` : "",
        "",
        `Rules:`,
        `1. Return a natural, human-sounding subject line (no "Subject:" prefix).`,
        `2. Write a clean email body with proper greeting, clear paragraphs, and polite sign-off.`,
        `3. Do not invent fake specific dates, dollar amounts, or company names unless provided; if needed, use clear square-bracket placeholders like [Date] or [Company Name].`,
        `4. Keep formatting plain text with clean line breaks (no Markdown bold/asterisks).`,
      ]
        .filter(Boolean)
        .join("\n");

      const ai = getGeminiClient();
      const response = await generateWithFallback(ai, {
        contents: prompt,
        systemInstruction:
          "You are an expert email ghostwriter. You draft clear, natural, mistake-free emails from minimal selections so users do not have to write anything from scratch.",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: {
              type: Type.STRING,
              description: "Clear, concise email subject line without any prefix.",
            },
            body: {
              type: Type.STRING,
              description: "Complete plain-text email body with greeting, paragraphs, and sign-off.",
            },
          },
          required: ["subject", "body"],
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText) as { subject?: string; body?: string };

      if (!parsed.subject || !parsed.body) {
        return res.status(502).json({ error: "AI returned an incomplete email draft. Please try again." });
      }

      return res.json({
        subject: parsed.subject.trim(),
        body: parsed.body.trim(),
      });
    } catch (err: unknown) {
      const { status, message } = formatApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  app.post("/api/email/refine", async (req: Request, res: Response) => {
    try {
      const { subject = "", body = "", action = "fix_mistakes", customInstruction = "" } = req.body ?? {};
      const safeSubject = String(subject).trim().slice(0, 300);
      const safeBody = String(body).trim().slice(0, 6000);
      const safeAction = String(action).slice(0, 60);
      const safeInstruction = String(customInstruction).trim().slice(0, 500);

      if (!safeBody) {
        return res.status(400).json({ error: "There is no email message to refine yet." });
      }

      const actionDescriptions: Record<string, string> = {
        fix_mistakes:
          "Carefully proofread the subject and body. Fix any grammar, spelling, punctuation, awkward phrasing, repetition, or robotic AI wording while keeping the user's exact intent and facts intact.",
        shorten: "Make the email tighter, clearer, and roughly 30-40% shorter without losing key information.",
        more_polite: "Soften the phrasing to sound warmer, more courteous, and appreciative while staying natural.",
        more_direct: "Make the email crisp, clear, and direct to the point while remaining respectful.",
        more_formal: "Elevate the language to a polished, formal business register.",
        expand: "Add helpful clarity, smoother transitions, and a slightly fuller explanation while staying concise.",
        custom: safeInstruction || "Improve clarity and flow.",
      };

      const directive = actionDescriptions[safeAction] || actionDescriptions.fix_mistakes;

      const prompt = [
        `Current Subject: ${safeSubject || "(No subject)"}`,
        "",
        `Current Email Body:`,
        safeBody,
        "",
        `Task: ${directive}`,
        safeAction !== "custom" && safeInstruction ? `Extra user instruction: ${safeInstruction}` : "",
        "",
        `Preserve any existing names, dates, or bracketed placeholders like [Date] unless fixing a typo around them. Output plain text only (no Markdown asterisks).`,
      ]
        .filter(Boolean)
        .join("\n");

      const ai = getGeminiClient();
      const response = await generateWithFallback(ai, {
        contents: prompt,
        systemInstruction:
          "You are a careful human-grade email editor. You fix mistakes, awkward AI phrasing, and tone issues cleanly while preserving the sender's details.",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            subject: {
              type: Type.STRING,
              description: "The corrected or refined email subject line.",
            },
            body: {
              type: Type.STRING,
              description: "The corrected or refined plain-text email body.",
            },
            changesMade: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "1 to 3 short, plain-English bullet points summarizing what was fixed or improved.",
            },
          },
          required: ["subject", "body", "changesMade"],
        },
      });

      const rawText = (response.text ?? "{}").trim();
      const parsed = JSON.parse(rawText) as {
        subject?: string;
        body?: string;
        changesMade?: string[];
      };

      if (!parsed.subject || !parsed.body) {
        return res.status(502).json({ error: "AI returned an incomplete edit. Please try again." });
      }

      return res.json({
        subject: parsed.subject.trim(),
        body: parsed.body.trim(),
        changesMade: Array.isArray(parsed.changesMade) ? parsed.changesMade.slice(0, 4) : [],
      });
    } catch (err: unknown) {
      const { status, message } = formatApiError(err);
      return res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AI Writer server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
