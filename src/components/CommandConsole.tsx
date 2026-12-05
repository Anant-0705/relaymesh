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
  {
    agentId: "triage",
    agentName: "01 · Intake & Triage",
    role: "Severity classification, deduplication & blast-radius scoping",
    status: "pending",
  },
  {
    agentId: "investigator",
    agentName: "02 · Root-Cause Investigator",
    role: "Stack-trace correlation, file localization & evidence synthesis",
    status: "pending",
  },
  {
    agentId: "remediator",
    agentName: "03 · Remediation Architect",
    role: "Minimal unified code diff, safe rollback & verification plan",
    status: "pending",
  },
  {
    agentId: "verifier",
    agentName: "04 · Policy & Safety Critic",
    role: "Deterministic policy audit, blast-radius check & approval gating",
    status: "pending",
  },
];

function severityBadge(sev: string) {
  if (sev === "SEV-1") return "bg-rose-500/15 text-rose-300 border-rose-500/30";
  if (sev === "SEV-2") return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  return "bg-sky-500/15 text-sky-300 border-sky-500/30";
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
      setErrorMsg(err instanceof Error ? err.message : "Failed to run orchestration.");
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
    a.download = `${runId || "relaymesh"}-postmortem.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-lg border border-slate-800 bg-[#0F141E] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold tracking-tight text-slate-100 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-sky-400" />
              Incident Telemetry Input
            </h2>
            <span className="text-[11px] font-mono text-slate-400">PRE-INFERENCE DLP ACTIVE</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
            {PRESET_SCENARIOS.map((sc) => {
              const active = selectedScenario === sc.id;
              return (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => selectPreset(sc.id)}
                  className={`text-left px-3 py-2 rounded-md border text-xs transition-all ${
                    active
                      ? "border-sky-500/70 bg-sky-500/10 text-slate-100"
                      : "border-slate-800 bg-[#0B0F17] text-slate-400 hover:border-slate-700 hover:text-slate-200"
                  }`}
                >
                  <div className="font-medium truncate">{sc.label}</div>
                  <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                    {sc.service} · {sc.severityHint}
                  </div>
                </button>
              );
            })}
          </div>

          <label className="block text-xs font-medium text-slate-400 mb-1.5">Production Logs / Stack Trace</label>
          <textarea
            value={logs}
            onChange={(e) => setLogs(e.target.value)}
            rows={10}
            spellCheck={false}
            className="w-full rounded-md border border-slate-800 bg-[#090C12] p-3 font-mono text-xs text-slate-200 leading-relaxed focus:outline-none focus:border-sky-500/60"
            placeholder="Paste raw production error logs, stack traces, or webhook payloads..."
          />

          <div className="mt-3">
            <label className="block text-xs font-medium text-slate-400 mb-1.5 flex items-center gap-1.5">
              <GitBranch className="w-3.5 h-3.5 text-slate-500" />
              Optional Public GitHub Repo or PR URL
            </label>
            <input
              type="url"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
              placeholder="https://github.com/owner/repo or .../pull/123"
              className="w-full rounded-md border border-slate-800 bg-[#090C12] px-3 py-2 font-mono text-xs text-slate-200 focus:outline-none focus:border-sky-500/60"
            />
          </div>

          {errorMsg && (
            <div className="mt-3 rounded-md border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <button
            type="button"
            onClick={runPipeline}
            disabled={running || logs.trim().length < 20}
            className="mt-4 w-full inline-flex items-center justify-center gap-2 rounded-md bg-sky-500 hover:bg-sky-400 disabled:opacity-50 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm py-2.5 px-4 transition-all active:scale-[0.99]"
          >
            <Play className="w-4 h-4 fill-current" />
            {running ? "Orchestrating 4-Agent Pipeline..." : "Run Multi-Agent Orchestration"}
          </button>
        </div>

        {signals && <SignalSummaryCard runId={runId} signals={signals} githubCtx={githubCtx} />}
      </div>

      <div className="lg:col-span-7 space-y-5">
        <AgentDagGrid steps={steps} running={running} totalLatencyMs={totalLatencyMs} />

        {triage && (
          <div className="rounded-lg border border-slate-800 bg-[#0F141E] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-mono text-slate-500 uppercase">Triage & Root-Cause Synthesis</div>
                <h3 className="text-base font-semibold text-slate-100 mt-0.5">{triage.incidentTitle}</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className={`font-mono text-xs px-2 py-0.5 rounded border ${severityBadge(triage.severity)}`}>
                  {triage.severity}
                </span>
                <span className="font-mono text-xs px-2 py-0.5 rounded border border-slate-700 bg-slate-800/60 text-slate-300">
                  {triage.category}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
              <div className="rounded-md bg-[#090C12] border border-slate-800/80 p-3">
                <div className="text-slate-400 font-medium mb-1">Blast Radius</div>
                <p className="text-slate-200 leading-relaxed">{triage.blastRadiusSummary}</p>
              </div>
              <div className="rounded-md bg-[#090C12] border border-slate-800/80 p-3">
                <div className="text-slate-400 font-medium mb-1">Immediate Containment</div>
                <p className="text-slate-200 leading-relaxed">{triage.immediateContainment}</p>
              </div>
            </div>

            {investigation && (
              <div className="border-t border-slate-800 pt-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                    <FileCode2 className="w-4 h-4 text-sky-400" />
                    Localized Root Cause
                  </span>
                  <span className="font-mono text-xs text-emerald-300">Confidence: {investigation.confidence}%</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">{investigation.rootCauseSummary}</p>
                <div className="space-y-1.5">
                  {investigation.suspectFiles.map((f, idx) => (
                    <div
                      key={`${f.path}-${idx}`}
                      className="rounded bg-[#090C12] border border-slate-800 px-3 py-2 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-1"
                    >
                      <span className="font-mono text-sky-300">
                        {f.path}:{f.lineRange}
                      </span>
                      <span className="text-slate-400">{f.reason}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {remediation && (
          <div className="rounded-lg border border-slate-800 bg-[#0F141E] p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-sky-400" />
                Synthesized Patch Diff ({remediation.strategy})
              </h3>
              <span className="font-mono text-xs text-slate-400">
                Est. Recovery: ~{remediation.estimatedRecoveryMinutes}m
              </span>
            </div>
            <p className="text-xs text-slate-300">{remediation.summary}</p>
            <DiffViewer diff={remediation.unifiedDiff} />
            <div className="rounded-md border border-slate-800 bg-[#090C12] px-3 py-2 flex items-center justify-between gap-3">
              <div className="text-xs font-mono text-amber-300 truncate">
                <span className="text-slate-500 mr-2">ROLLBACK:</span>
                {remediation.rollbackCommand}
              </div>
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
