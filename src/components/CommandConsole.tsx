"use client";

import React, { useState } from "react";
import { FileCode2, GitBranch, Play, Terminal, Wrench } from "lucide-react";
import type {
  AgentStepTelemetry,
  GitHubContext,
  InvestigationOutput,
  LogSignals,
  RemediationOutput,
  StreamEvent,
  TriageOutput,
  VerificationOutput,
} from "@/lib/agents/schemas";
import { PRESET_SCENARIOS } from "@/lib/scenarios";
import { AgentDagGrid } from "./AgentDagGrid";
import { DiffViewer } from "./DiffViewer";
import { PolicyAuditCard } from "./PolicyAuditCard";
import { SignalSummaryCard } from "./SignalSummaryCard";

const INITIAL_STEPS: AgentStepTelemetry[] = [
  { agentId: "triage", agentName: "1. Read & Protect Logs", role: "Severity & privacy check", status: "pending" },
  { agentId: "investigator", agentName: "2. Find the Exact Bug", role: "Broken file localization", status: "pending" },
  { agentId: "remediator", agentName: "3. Write the Code Fix", role: "Minimal patch & undo command", status: "pending" },
  { agentId: "verifier", agentName: "4. Safety Check", role: "Block risky ops & require approval", status: "pending" },
];

function severityBadge(sev: string) {
  if (sev === "SEV-1") return "bg-rose-50 text-rose-800 border-rose-200";
  if (sev === "SEV-2") return "bg-amber-50 text-amber-800 border-amber-200";
  return "bg-blue-50 text-blue-800 border-blue-200";
}

export default function CommandConsole() {
  const [selectedScenario, setSelectedScenario] = useState(PRESET_SCENARIOS[0].id);
  const [logs, setLogs] = useState(PRESET_SCENARIOS[0].logs);
  const [githubUrl, setGithubUrl] = useState("");
  const [running, setRunning] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [runId, setRunId] = useState<string | null>(null);
  const [totalLatencyMs, setTotalLatencyMs] = useState<number | null>(null);
  const [signals, setSignals] = useState<LogSignals | null>(null);
  const [githubCtx, setGithubCtx] = useState<GitHubContext | null>(null);
  const [steps, setSteps] = useState<AgentStepTelemetry[]>(INITIAL_STEPS);
  const [postmortem, setPostmortem] = useState<string>("");
  const [approvalState, setApprovalState] = useState<"pending" | "approved" | "rejected">("pending");
  const [approvalTime, setApprovalTime] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const selectPreset = (id: string) => {
    const found = PRESET_SCENARIOS.find((s) => s.id === id);
    if (!found) return;
    setSelectedScenario(found.id);
    setLogs(found.logs);
    setGithubUrl(found.githubUrl);
    setErrorMsg(null);
  };

  const runPipeline = async () => {
    setRunning(true);
    setErrorMsg(null);
    setRunId(null);
    setTotalLatencyMs(null);
    setSignals(null);
    setGithubCtx(null);
    setPostmortem("");
    setApprovalState("pending");
    setApprovalTime(null);
    setSteps(INITIAL_STEPS.map((s) => ({ ...s, status: "pending", latencyMs: undefined, output: undefined })));

    try {
      const res = await fetch("/api/orchestrate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ logs, githubUrl }),
      });

      if (!res.ok || !res.body) {
        const errBody = await res.json().catch(() => ({ error: "Request failed." }));
        throw new Error(errBody.error || `HTTP ${res.status}`);
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() || "";

        for (const chunk of chunks) {
          const line = chunk.trim();
          if (!line.startsWith("data:")) continue;
          const event = JSON.parse(line.slice(5).trim()) as StreamEvent;

          if (event.type === "init") {
            setRunId(event.runId);
            setSignals(event.signals);
            setGithubCtx(event.github || null);
          } else if (event.type === "agent_start") {
            setSteps((prev) =>
              prev.map((s) => (s.agentId === event.agentId ? { ...s, status: "running", toolsUsed: event.toolsUsed } : s))
            );
          } else if (event.type === "agent_complete") {
            setSteps((prev) =>
              prev.map((s) =>
                s.agentId === event.agentId
                  ? { ...s, status: "completed", latencyMs: event.latencyMs, model: event.model, output: event.output }
                  : s
              )
            );
          } else if (event.type === "agent_error") {
            setErrorMsg(event.error);
            setSteps((prev) => prev.map((s) => (s.status === "running" ? { ...s, status: "error", error: event.error } : s)));
          } else if (event.type === "complete") {
            setTotalLatencyMs(event.totalLatencyMs);
            setPostmortem(event.postmortemMarkdown);
          }
        }
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : "Failed to run analysis.");
    } finally {
      setRunning(false);
    }
  };

  const triage = steps.find((s) => s.agentId === "triage")?.output as TriageOutput | undefined;
  const investigation = steps.find((s) => s.agentId === "investigator")?.output as InvestigationOutput | undefined;
  const remediation = steps.find((s) => s.agentId === "remediator")?.output as RemediationOutput | undefined;
  const verification = steps.find((s) => s.agentId === "verifier")?.output as VerificationOutput | undefined;

  const copyPostmortem = async () => {
    if (!postmortem) return;
    await navigator.clipboard.writeText(postmortem);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const downloadPostmortem = () => {
    if (!postmortem) return;
    const blob = new Blob([postmortem], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${runId || "relaymesh"}-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Crash Log Input */}
      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-xl border border-[#E4E2DC] bg-white p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-semibold text-[#1A1A18] flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#1D4ED8]" />
              1. Pick a sample or paste your own logs
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            {PRESET_SCENARIOS.map((sc) => {
              const active = selectedScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => selectPreset(sc.id)}
                  className={`text-left px-3 py-2.5 rounded-lg border text-xs transition-colors ${
                    active
                      ? "border-[#1D4ED8] bg-blue-50/70 text-[#1A1A18]"
                      : "border-[#E4E2DC] bg-[#FAFAF8] text-[#5E5D57] hover:border-[#C7C5BC] hover:text-[#1A1A18]"
                  }`}
                >
                  <div className="font-semibold truncate">{sc.label}</div>
                  <div className="text-[11px] font-mono text-[#5E5D57] mt-0.5">
                    {sc.service} · {sc.severityHint}
                  </div>
                </button>
              );
            })}
          </div>

          <label className="block text-sm font-medium text-[#1A1A18] mb-1.5">
            Crash log or error messages (editable)
          </label>
          <textarea
            value={logs}
            onChange={(e) => setLogs(e.target.value)}
            rows={9}
            spellCheck={false}
            className="w-full rounded-lg border border-[#D4D2CA] bg-[#FAFAF8] p-3 font-mono text-xs text-[#1A1A18] leading-relaxed focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
            placeholder="Paste any error log or stack trace here..."
          />

          <div className="mt-3">
            <label className="block text-sm font-medium text-[#1A1A18] mb-1.5 flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-[#5E5D57]" />
              Optional public GitHub repo or Pull Request URL
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/owner/repo"
              className="w-full rounded-lg border border-[#D4D2CA] bg-[#FAFAF8] px-3 py-2 font-mono text-xs text-[#1A1A18] focus:outline-none focus:border-[#1D4ED8] focus:bg-white"
            />
          </div>

          {errorMsg && (
            <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={runPipeline}
            disabled={running || logs.trim().length < 20}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium text-sm py-3 px-4 transition-colors"
          >
            <Play className="w-4 h-4 fill-current" />
            {running ? "Analyzing crash logs live..." : "Find Bug & Write Safe Fix"}
          </button>
        </div>

        {signals && <SignalSummaryCard runId={runId} signals={signals} githubCtx={githubCtx} />}
      </div>

      {/* Right: Live Results */}
      <div className="lg:col-span-7 space-y-5">
        <AgentDagGrid steps={steps} running={running} totalLatencyMs={totalLatencyMs} />

        {triage && (
          <div className="rounded-xl border border-[#E4E2DC] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-xs font-mono text-[#5E5D57]">What broke &amp; why</div>
                <h3 className="text-lg font-semibold text-[#1A1A18] mt-0.5">{triage.incidentTitle}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-mono text-xs px-2.5 py-0.5 rounded-md border ${severityBadge(triage.severity)}`}>
                  {triage.severity}
                </span>
                <span className="font-mono text-xs px-2.5 py-0.5 rounded-md border border-[#E4E2DC] bg-[#F8F7F4] text-[#5E5D57]">
                  {triage.category}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg bg-[#FAFAF8] border border-[#E4E2DC] p-3.5">
                <div className="text-xs font-semibold text-[#5E5D57] mb-1">Who is affected</div>
                <p className="text-[#1A1A18] leading-relaxed">{triage.blastRadiusSummary}</p>
              </div>
              <div className="rounded-lg bg-[#FAFAF8] border border-[#E4E2DC] p-3.5">
                <div className="text-xs font-semibold text-[#5E5D57] mb-1">Quick way to stop the bleeding</div>
                <p className="text-[#1A1A18] leading-relaxed">{triage.immediateContainment}</p>
              </div>
            </div>

            {investigation && (
              <div className="border-t border-[#E4E2DC] pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-[#1A1A18] flex items-center gap-1.5">
                    <FileCode2 className="w-4 h-4 text-[#1D4ED8]" />
                    Root Cause Found
                  </span>
                  <span className="font-mono text-xs text-emerald-700 tabular-nums">
                    Confidence: {investigation.confidence}%
                  </span>
                </div>
                <p className="text-sm text-[#3F3E39] leading-relaxed">{investigation.rootCauseSummary}</p>
                <div className="space-y-1.5">
                  {investigation.suspectFiles.map((f, idx) => (
                    <div
                      key={`${f.path}-${idx}`}
                      className="rounded-lg bg-[#FAFAF8] border border-[#E4E2DC] px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <span className="font-mono text-[#1D4ED8] font-medium">
                        {f.path}:{f.lineRange}
                      </span>
                      <span className="text-[#5E5D57]">{f.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {remediation && (
          <div className="rounded-xl border border-[#E4E2DC] bg-white p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-semibold text-[#1A1A18] flex items-center gap-2">
                <Wrench className="w-4 h-4 text-[#1D4ED8]" />
                Suggested Code Fix
              </h3>
              <span className="font-mono text-xs text-[#5E5D57] tabular-nums">
                Est. fix time: ~{remediation.estimatedRecoveryMinutes} min
              </span>
            </div>
            <p className="text-sm text-[#3F3E39]">{remediation.summary}</p>
            <DiffViewer diff={remediation.unifiedDiff} />
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs font-mono text-amber-900 overflow-x-auto">
              <span className="font-semibold mr-2">Undo command:</span>
              {remediation.rollbackCommand}
            </div>
          </div>
        )}

        {verification && (
          <PolicyAuditCard
            verification={verification}
            approvalState={approvalState}
            approvalTime={approvalTime}
            postmortem={postmortem}
            copied={copied}
            onApprove={() => {
              setApprovalState("approved");
              setApprovalTime(new Date().toLocaleTimeString());
            }}
            onReject={() => {
              setApprovalState("rejected");
              setApprovalTime(new Date().toLocaleTimeString());
            }}
            onCopyPostmortem={copyPostmortem}
            onDownloadPostmortem={downloadPostmortem}
          />
        )}
      </div>
    </div>
  );
}
