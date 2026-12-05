import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";

const MODEL_ID = "gemini-3.5-flash-lite";

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({ apiKey });
}

export async function callStructuredAgent<T>(params: {
  systemInstruction: string;
  userPrompt: string;
  schema: z.ZodType<T>;
  jsonShapeHint: string;
}): Promise<{ data: T; latencyMs: number; model: string }> {
  const start = Date.now();
  const ai = getClient();

  const fullPrompt = `${params.userPrompt}

Return ONLY valid raw JSON (no markdown fences, no commentary) matching this exact TypeScript/JSON shape:
${params.jsonShapeHint}`;

  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL_ID,
        contents: fullPrompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: "application/json",
          temperature: 0.2,
        },
      });

      const rawText = (response.text || "").trim();
      const cleaned = rawText
        .replace(/^```json\s*/i, "")
        .replace(/^```\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();

      const parsed = JSON.parse(cleaned);
      const validated = params.schema.parse(parsed);
      return {
        data: validated,
        latencyMs: Date.now() - start,
        model: MODEL_ID,
      };
    } catch (err) {
      lastErr = err;
    }
  }

  throw new Error(
    `Agent structured output failed after retries: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`
  );
}
