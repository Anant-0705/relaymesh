import { NextResponse } from "next/server";
import { RELAYMESH_MODEL_ID } from "@/lib/agents/constants";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "RelayMesh Multi-Agent Orchestrator",
    version: "1.2.0",
    model: RELAYMESH_MODEL_ID,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
}
