"use client";

import React from "react";
import { Activity, CheckCircle2, Clock } from "lucide-react";
import type { AgentStepTelemetry } from "@/lib/agents/schemas";

interface AgentDagGridProps {
  steps: AgentStepTelemetry[];
  running: boolean;
  totalLatencyMs: number | null;
}

export function AgentDagGrid({ steps, running, totalLatencyMs }: AgentDagGridProps) {
  return (
    <div className="rounded-lg border border-slate-800 bg-[#0F141E] p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold tracking-tight text-slate-100 flex items-center gap-2">
          <Activity className="w-4 h-4 text-sky-400" />
          Live Multi-Agent Execution DAG
        </h2>
        {totalLatencyMs !== null ? (
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 px-2.5 py-0.5 rounded">
            <Clock className="w-3 h-3" />
            Completed in {(totalLatencyMs / 1000).toFixed(2)}s
          </span>
        ) : running ? (
          <span className="font-mono text-xs text-sky-300">STREAMING SSE TELEMETRY...</span>
        ) : (
          <span className="font-mono text-xs text-slate-500">IDLE · READY</span>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {steps.map((step) => (
          <div
            key={step.agentId}
            className={`rounded-md border p-3.5 transition-all ${
              step.status === "running"
                ? "bg-[#141B29] agent-running"
                : step.status === "completed"
                  ? "border-emerald-500/35 bg-[#0C1418]"
                  : step.status === "error"
                    ? "border-rose-500/40 bg-rose-950/20"
                    : "border-slate-800/90 bg-[#0B0F17]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-100">{step.agentName}</span>
              {step.status === "completed" && (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {step.latencyMs}ms
                </span>
              )}
              {step.status === "running" && <span className="font-mono text-[11px] text-sky-400">RUNNING</span>}
              {step.status === "pending" && <span className="font-mono text-[11px] text-slate-600">QUEUED</span>}
              {step.status === "error" && <span className="font-mono text-[11px] text-rose-400">ERROR</span>}
            </div>
            <p className="text-[11px] text-slate-400 mt-1 leading-snug">{step.role}</p>
            {step.toolsUsed && step.toolsUsed.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-2">
                {step.toolsUsed.map((tool) => (
                  <span
                    key={tool}
                    className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400"
                  >
                    {tool}()
                  </span>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
