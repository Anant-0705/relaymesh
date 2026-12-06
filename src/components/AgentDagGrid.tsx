"use client";

import React from "react";
import { Activity, CheckCircle2, Clock } from "lucide-react";
import type { AgentStepTelemetry } from "@/lib/agents/schemas";

interface AgentDagGridProps {
  steps: AgentStepTelemetry[];
  running: boolean;
  totalLatencyMs: number | null;
}

const FRIENDLY_NAMES: Record<AgentStepTelemetry["agentId"], { title: string; desc: string }> = {
  triage: {
    title: "1. Read & Protect Logs",
    desc: "Checks how serious the outage is, hides leaked passwords, and lists affected services.",
  },
  investigator: {
    title: "2. Find the Exact Bug",
    desc: "Traces error lines and recent code changes to locate the exact file that broke.",
  },
  remediator: {
    title: "3. Write the Code Fix",
    desc: "Drafts the smallest safe code patch plus an easy undo command.",
  },
  verifier: {
    title: "4. Safety Check",
    desc: "Scans the fix for risky commands and enforces human approval on major outages.",
  },
};

export function AgentDagGrid({ steps, running, totalLatencyMs }: AgentDagGridProps) {
  return (
    <div className="rounded-xl border border-[#E4E2DC] bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <h2 className="text-base font-semibold text-[#1A1A18] flex items-center gap-2">
          <Activity className="w-4 h-4 text-[#1D4ED8]" />
          Live 4-Step Progress
        </h2>
        {totalLatencyMs !== null ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md tabular-nums">
            <Clock className="w-3.5 h-3.5" />
            Done in {(totalLatencyMs / 1000).toFixed(2)}s
          </span>
        ) : running ? (
          <span className="font-mono text-xs text-[#1D4ED8] bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-md">
            Working live...
          </span>
        ) : (
          <span className="font-mono text-xs text-[#5E5D57]">Ready to run</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {steps.map((step) => {
          const friendly = FRIENDLY_NAMES[step.agentId];
          return (
            <div
              key={step.agentId}
              className={`rounded-lg border p-4 transition-colors ${
                step.status === "running"
                  ? "agent-running"
                  : step.status === "completed"
                    ? "border-emerald-200 bg-emerald-50/40"
                    : step.status === "error"
                      ? "border-rose-200 bg-rose-50"
                      : "border-[#E4E2DC] bg-[#FAFAF8]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-[#1A1A18]">{friendly.title}</span>
                {step.status === "completed" && (
                  <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-700 tabular-nums">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {step.latencyMs}ms
                  </span>
                )}
                {step.status === "running" && <span className="font-mono text-xs text-[#1D4ED8]">Running</span>}
                {step.status === "pending" && <span className="font-mono text-xs text-[#8C8B84]">Waiting</span>}
                {step.status === "error" && <span className="font-mono text-xs text-rose-700">Error</span>}
              </div>
              <p className="text-xs text-[#5E5D57] mt-1.5 leading-relaxed">{friendly.desc}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
