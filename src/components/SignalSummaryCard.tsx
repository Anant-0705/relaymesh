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
    <div className="rounded-xl border border-[#E4E2DC] bg-white p-5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-[#1A1A18] flex items-center gap-1.5">
          <Lock className="w-4 h-4 text-emerald-700" />
          Log Scan &amp; Privacy Check
        </span>
        <span className="font-mono text-xs text-[#5E5D57]">{runId}</span>
      </div>
      <div className="grid grid-cols-4 gap-2 text-center tabular-nums">
        <div className="rounded-lg bg-[#F8F7F4] border border-[#E4E2DC] p-2.5">
          <div className="font-mono text-base font-semibold text-[#1A1A18]">{signals.lineCount}</div>
          <div className="text-[11px] text-[#5E5D57]">Lines read</div>
        </div>
        <div className="rounded-lg bg-[#F8F7F4] border border-[#E4E2DC] p-2.5">
          <div className="font-mono text-base font-semibold text-rose-700">{signals.errorCount}</div>
          <div className="text-[11px] text-[#5E5D57]">Errors</div>
        </div>
        <div className="rounded-lg bg-[#F8F7F4] border border-[#E4E2DC] p-2.5">
          <div className="font-mono text-base font-semibold text-amber-700">{signals.http5xxCount}</div>
          <div className="text-[11px] text-[#5E5D57]">Server 5xx</div>
        </div>
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2.5">
          <div className="font-mono text-base font-semibold text-emerald-800">{signals.redactedSecretsCount}</div>
          <div className="text-[11px] text-emerald-800">Secrets hidden</div>
        </div>
      </div>
      {signals.detectedFiles.length > 0 && (
        <div className="text-xs font-mono text-[#5E5D57]">
          <span className="text-[#1A1A18] font-medium">Files mentioned: </span>
          {signals.detectedFiles.join(", ")}
        </div>
      )}
      {githubCtx && (
        <div className="text-xs font-mono text-[#1D4ED8] border-t border-[#E4E2DC] pt-2">
          GitHub checked: {githubCtx.repo} ({githubCtx.recentCommits.length} recent commits loaded)
        </div>
      )}
    </div>
  );
}
