"use client";

import React, { useState } from "react";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  FileCode2,
  GitBranch,
  Lock,
  Play,
  ShieldAlert,
  ShieldCheck,
  Terminal,
  Wrench,
  XCircle,
} from "lucide-react";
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

function statusPill(status: "PASS" | "WARN" | "FAIL") {
  if (status === "PASS") return "bg-emerald-500/15 text-emerald-300 border-emerald-500/30";
  if (status === "WARN") return "bg-amber-500/15 text-amber-300 border-amber-500/30";
  return "bg-rose-500/15 text-rose-300 border-rose-500/30";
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
              prev.map((s) =>
                s.agentId === event.agentId
                  ? { ...s, status: "running", toolsUsed: event.toolsUsed }
                  : s
              )
            );
          } else if (event.type === "agent_complete") {
            setSteps((prev) =>
              prev.map((s) =>
                s.agentId === event.agentId
                  ? {
                      ...s,
                      status: "completed",
                      latencyMs: event.latencyMs,
                      model: event.model,
                      output: event.output,
                    }
                  : s
              )
            );
          } else if (event.type === "agent_error") {
            setErrorMsg(event.error);
            setSteps((prev) =>
              prev.map((s) =>
                s.status === "running" ? { ...s, status: "error", error: event.error } : s
              )
            );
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
      {/* LEFT: INCIDENT INPUT & TELEMETRY */}
      <div className="lg:col-span-5 space-y-5">
        <div className="rounded-lg border border-slate-800 bg-[#0F141E] p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold tracking-tight text-slate-100 flex items-center gap-2">
              <Terminal className="w-4 h-4 text-sky-400" />
              Incident Telemetry Input
            </h2>
            <span className="text-[11px] font-mono text-slate-400">PRE-INFERENCE DLP ACTIVE</span>
          </div>

          {/* Preset selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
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

          <label className="block text-xs font-medium text-slate-400 mb-1.5">
            Production Logs / Stack Trace
          </label>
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

        {/* Pre-inference deterministic signals */}
        {signals && (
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
                <div className="font-mono text-sm font-semibold text-emerald-400">
                  {signals.redactedSecretsCount}
                </div>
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
        )}
      </div>

      {/* RIGHT: LIVE 4-AGENT DAG EXECUTION & OUTPUTS */}
      <div className="lg:col-span-7 space-y-5">
        {/* DAG Status Strip */}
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
                  {step.status === "running" && (
                    <span className="font-mono text-[11px] text-sky-400">RUNNING</span>
                  )}
                  {step.status === "pending" && (
                    <span className="font-mono text-[11px] text-slate-600">QUEUED</span>
                  )}
                  {step.status === "error" && (
                    <span className="font-mono text-[11px] text-rose-400">ERROR</span>
                  )}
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

        {/* Agent 1 + 2 Findings */}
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
                  <span className="font-mono text-xs text-emerald-300">
                    Confidence: {investigation.confidence}%
                  </span>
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

        {/* Agent 3: Unified Diff & Rollback */}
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

            <pre className="rounded-md border border-slate-800 bg-[#090C12] p-3.5 overflow-x-auto text-xs leading-relaxed">
              {remediation.unifiedDiff.split("\n").map((line, i) => {
                const cls = line.startsWith("+") && !line.startsWith("+++")
                  ? "text-emerald-300 bg-emerald-500/10 block -mx-3.5 px-3.5"
                  : line.startsWith("-") && !line.startsWith("---")
                    ? "text-rose-300 bg-rose-500/10 block -mx-3.5 px-3.5"
                    : line.startsWith("@@")
                      ? "text-sky-400 block"
                      : "text-slate-300 block";
                return (
                  <span key={i} className={cls}>
                    {line || " "}
                  </span>
                );
              })}
            </pre>

            <div className="rounded-md border border-slate-800 bg-[#090C12] px-3 py-2 flex items-center justify-between gap-3">
              <div className="text-xs font-mono text-amber-300 truncate">
                <span className="text-slate-500 mr-2">ROLLBACK:</span>
                {remediation.rollbackCommand}
              </div>
            </div>
          </div>
        )}

        {/* Agent 4: Deterministic Policy Audit + Human Approval Gate */}
        {verification && (
          <div className="rounded-lg border border-slate-800 bg-[#0F141E] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-100 flex items-center gap-2">
                {verification.verdict === "BLOCKED" ? (
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                ) : (
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                )}
                Policy Critic & Human-in-the-Loop Gate
              </h3>
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-slate-300">
                  Safety: {verification.safetyScore}/100
                </span>
                <span
                  className={`font-mono text-xs px-2.5 py-0.5 rounded border ${
                    verification.verdict === "BLOCKED"
                      ? "bg-rose-500/15 text-rose-300 border-rose-500/40"
                      : verification.verdict === "HUMAN_APPROVAL_REQUIRED"
                        ? "bg-amber-500/15 text-amber-300 border-amber-500/40"
                        : "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                  }`}
                >
                  {verification.verdict}
                </span>
              </div>
            </div>

            <div className="space-y-2">
              {verification.policyChecks.map((check, i) => (
                <div
                  key={i}
                  className="rounded-md bg-[#090C12] border border-slate-800 px-3 py-2 flex items-start justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-slate-200">{check.rule}</div>
                    <div className="text-slate-400 mt-0.5">{check.detail}</div>
                  </div>
                  <span className={`font-mono text-[10px] px-2 py-0.5 rounded border shrink-0 ${statusPill(check.status)}`}>
                    {check.status}
                  </span>
                </div>
              ))}
            </div>

            <p className="text-xs text-slate-300 border-l-2 border-sky-500 pl-3">
              {verification.reviewerRationale}
            </p>

            {/* Human Approval Actions */}
            <div className="border-t border-slate-800 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                {verification.verdict !== "BLOCKED" && approvalState === "pending" && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setApprovalState("approved");
                        setApprovalTime(new Date().toLocaleTimeString());
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs px-3.5 py-2 transition-all"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Approve Patch & Seal Audit
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setApprovalState("rejected");
                        setApprovalTime(new Date().toLocaleTimeString());
                      }}
                      className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 hover:border-rose-500/60 text-slate-300 hover:text-rose-200 text-xs px-3.5 py-2 transition-all"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Reject & Escalate
                    </button>
                  </>
                )}
                {approvalState === "approved" && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300">
                    <CheckCircle2 className="w-4 h-4" />
                    APPROVED BY OPERATOR AT {approvalTime}
                  </span>
                )}
                {approvalState === "rejected" && (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-rose-300">
                    <AlertTriangle className="w-4 h-4" />
                    REJECTED & ESCALATED AT {approvalTime}
                  </span>
                )}
              </div>

              {postmortem && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={copyPostmortem}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 hover:border-slate-500 text-slate-200 text-xs px-3 py-2 transition-all"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copied ? "Copied MD" : "Copy Postmortem"}
                  </button>
                  <button
                    type="button"
                    onClick={downloadPostmortem}
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-700 hover:border-slate-500 text-slate-200 text-xs px-3 py-2 transition-all"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Export .md
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
