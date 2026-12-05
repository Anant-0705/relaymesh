import { NextResponse } from "next/server";
import { PRESET_SCENARIOS } from "@/lib/scenarios";

export async function GET() {
  return NextResponse.json({
    count: PRESET_SCENARIOS.length,
    scenarios: PRESET_SCENARIOS,
  });
}
