import { GoogleGenAI } from "@google/genai";
import type { z } from "zod";
import { LLM_MAX_RETRIES, LLM_TEMPERATURE, RELAYMESH_MODEL_ID } from "./constants";

function getClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({ apiKey });
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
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
  for (let attempt = 0; attempt <= LLM_MAX_RETRIES; attempt++) {
    try {
      const response = await ai.models.generateContent({
        model: RELAYMESH_MODEL_ID,
        contents: fullPrompt,
        config: {
          systemInstruction: params.systemInstruction,
          responseMimeType: "application/json",
          temperature: LLM_TEMPERATURE,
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
        model: RELAYMESH_MODEL_ID,
      };
    } catch (err) {
      lastErr = err;
      if (attempt < LLM_MAX_RETRIES) {
        const backoffMs = 250 * Math.pow(2, attempt) + Math.floor(Math.random() * 120);
        await sleep(backoffMs);
      }
    }
  }

  throw new Error(
    `Agent structured output failed after retries: ${lastErr instanceof Error ? lastErr.message : String(lastErr)}`
  );
}
