"use client";

import React from "react";
import { Lock } from "lucide-react";
import type { GitHubContext, LogSignals } from "@/lib/agents/schemas";

interface SignalSummaryCardProps {
  runId: string | null;
  signals: LogSignals;
  githubCtx: GitHubContext | null;
}

export function SignalSummaryCard({ runId, signals, githubCtx }: SignalSummaryCardProps) {
  return (
    <div className="rounded-lg border border-slate-800 bg-[#0F141E] p-4 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-emerald-400" />
          Deterministic Pre-Inference Telemetry
        </span>
        <span className="font-mono text-[11px] text-slate-400">{runId}</span>
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        <div className="rounded bg-[#090C12] border border-slate-800/80 p-2">
          <div className="font-mono text-sm font-semibold text-slate-100">{signals.lineCount}</div>
          <div className="text-[10px] text-slate-500">Log Lines</div>
        </div>
        <div className="rounded bg-[#090C12] border border-slate-800/80 p-2">
          <div className="font-mono text-sm font-semibold text-rose-400">{signals.errorCount}</div>
          <div className="text-[10px] text-slate-500">Errors</div>
        </div>
        <div className="rounded bg-[#090C12] border border-slate-800/80 p-2">
          <div className="font-mono text-sm font-semibold text-amber-400">{signals.http5xxCount}</div>
          <div className="text-[10px] text-slate-500">HTTP 5xx</div>
        </div>
        <div className="rounded bg-[#090C12] border border-slate-800/80 p-2">
          <div className="font-mono text-sm font-semibold text-emerald-400">{signals.redactedSecretsCount}</div>
          <div className="text-[10px] text-slate-500">Secrets Scrubbed</div>
        </div>
      </div>
      {signals.detectedFiles.length > 0 && (
        <div className="text-[11px] font-mono text-slate-400">
          <span className="text-slate-500">Detected files: </span>
          {signals.detectedFiles.join(", ")}
        </div>
      )}
      {githubCtx && (
        <div className="text-[11px] font-mono text-sky-300/90 border-t border-slate-800 pt-2">
          GitHub: {githubCtx.repo} ({githubCtx.recentCommits.length} recent commits fetched)
        </div>
      )}
    </div>
  );
}
