import crypto from "node:crypto";
import { callStructuredAgent } from "./llm";
import {
  InvestigationOutputSchema,
  RemediationOutputSchema,
  TriageOutputSchema,
  VerificationOutputSchema,
  type InvestigationOutput,
  type RemediationOutput,
  type StreamEvent,
  type TriageOutput,
  type VerificationOutput,
} from "./schemas";
import { evaluateDeterministicPolicies, extractLogSignals, fetchGitHubContext } from "./tools";

function buildPostmortemMarkdown(params: {
  runId: string;
  startedAt: string;
  totalLatencyMs: number;
  triage: TriageOutput;
  investigation: InvestigationOutput;
  remediation: RemediationOutput;
  verification: VerificationOutput;
}): string {
  const { runId, startedAt, totalLatencyMs, triage, investigation, remediation, verification } = params;
  return `# Incident Postmortem — ${triage.incidentTitle}

- **Run ID:** \`${runId}\`
- **Timestamp:** ${startedAt}
- **Severity:** ${triage.severity} (${triage.category})
- **Affected Services:** ${triage.affectedServices.join(", ")}
- **Orchestration Time:** ${(totalLatencyMs / 1000).toFixed(2)}s
- **Verification Verdict:** \`${verification.verdict}\` (Safety Score: ${verification.safetyScore}/100)

## 1. Executive Summary & Blast Radius
${triage.blastRadiusSummary}

**Immediate Containment:** ${triage.immediateContainment}

## 2. Root Cause Analysis (Confidence: ${investigation.confidence}%)
${investigation.rootCauseSummary}

### Suspect Files
${investigation.suspectFiles.map((f) => `- \`${f.path}\` (${f.lineRange}): ${f.reason}`).join("\n")}

### Evidence Chain
${investigation.evidenceChain.map((e, i) => `${i + 1}. ${e}`).join("\n")}

## 3. Proposed Remediation (${remediation.strategy})
${remediation.summary}

\`\`\`diff
${remediation.unifiedDiff}
\`\`\`

### Rollback Command
\`\`\`bash
${remediation.rollbackCommand}
\`\`\`

### Verification Checklist
${remediation.verificationSteps.map((s) => `- [ ] ${s}`).join("\n")}

## 4. Policy & Safety Audit
${verification.policyChecks.map((c) => `- **[${c.status}] ${c.rule}:** ${c.detail}`).join("\n")}

**Reviewer Rationale:** ${verification.reviewerRationale}
`;
}

export async function runMultiAgentOrchestration(params: {
  rawLogs: string;
  githubUrl?: string;
  onEvent: (event: StreamEvent) => void;
}) {
  const runStart = Date.now();
  const runId = `rm_${crypto.randomBytes(4).toString("hex")}`;
  const startedAt = new Date().toISOString();

  const signals = extractLogSignals(params.rawLogs);
  const github = await fetchGitHubContext(params.githubUrl);

  params.onEvent({ type: "init", runId, startedAt, signals, github });

  const githubContextText = github
    ? `\nGitHub Context (${github.repo}):\nRecent Commits:\n${github.recentCommits
        .map((c) => `- ${c.sha}: ${c.message} (${c.author})`)
        .join("\n")}${
        github.prTitle
          ? `\nPR: ${github.prTitle}\nChanged Files: ${(github.prFiles || [])
              .map((f) => `${f.filename} (+${f.additions}/-${f.deletions})`)
              .join(", ")}`
          : ""
      }`
    : "\nGitHub Context: None provided.";

  // AGENT 1: Triage & Containment
  params.onEvent({
    type: "agent_start",
    agentId: "triage",
    agentName: "01 · Intake & Triage",
    role: "Severity classification, deduplication & blast-radius scoping",
    toolsUsed: ["extractLogSignals", "secretRedactor", ...(github ? ["fetchGitHubContext"] : [])],
  });

  const triageRes = await callStructuredAgent({
    systemInstruction:
      "You are a Principal Site Reliability Engineer performing incident intake and triage. Be concise, technical, and strictly grounded in the logs.",
    userPrompt: `Telemetry signals:
- Total lines: ${signals.lineCount}, Error lines: ${signals.errorCount}, HTTP 5xx: ${signals.http5xxCount}
- Detected files: ${signals.detectedFiles.join(", ") || "none"}
${githubContextText}

LOGS:
${signals.sanitizedLogs}`,
    schema: TriageOutputSchema,
    jsonShapeHint: `{
  "incidentTitle": "short concrete title",
  "severity": "SEV-1" | "SEV-2" | "SEV-3" | "SEV-4",
  "category": "Database & Persistence" | "Auth & Security" | "Distributed Systems / Concurrency" | "API & Networking" | "Memory / Resource Exhaustion" | "CI/CD & Configuration",
  "affectedServices": ["service-a"],
  "blastRadiusSummary": "1-2 sentences on user/system impact",
  "immediateContainment": "concrete immediate mitigation step",
  "dedupeFingerprint": "snake_case_stable_key"
}`,
  });

  params.onEvent({
    type: "agent_complete",
    agentId: "triage",
    latencyMs: triageRes.latencyMs,
    model: triageRes.model,
    output: triageRes.data,
  });

  // AGENT 2: Root-Cause Investigator
  params.onEvent({
    type: "agent_start",
    agentId: "investigator",
    agentName: "02 · Root-Cause Investigator",
    role: "Stack-trace correlation, file localization & evidence synthesis",
    toolsUsed: ["stackTraceCorrelator", "filePathExtractor"],
  });

  const invRes = await callStructuredAgent({
    systemInstruction:
      "You are a Staff Distributed Systems Debugger. Trace exact fault lines and cite log evidence without inventing nonexistent services.",
    userPrompt: `Triage Summary:
${JSON.stringify(triageRes.data, null, 2)}
${githubContextText}

LOGS:
${signals.sanitizedLogs}`,
    schema: InvestigationOutputSchema,
    jsonShapeHint: `{
  "rootCauseSummary": "2-3 sentence technical root cause",
  "suspectFiles": [{ "path": "src/...", "lineRange": "80-95", "reason": "why this code failed" }],
  "evidenceChain": ["step 1 observed in logs", "step 2 observed in logs"],
  "contributingFactors": ["factor 1", "factor 2"],
  "confidence": 92
}`,
  });

  params.onEvent({
    type: "agent_complete",
    agentId: "investigator",
    latencyMs: invRes.latencyMs,
    model: invRes.model,
    output: invRes.data,
  });

  // AGENT 3: Remediation & Patch Architect
  params.onEvent({
    type: "agent_start",
    agentId: "remediator",
    agentName: "03 · Remediation Architect",
    role: "Minimal unified code diff, safe rollback & verification plan",
    toolsUsed: ["unifiedDiffSynthesizer", "rollbackPlanner"],
  });

  const remRes = await callStructuredAgent({
    systemInstruction:
      "You are a Principal Software Engineer generating minimal, safe, production-grade unified diffs and rollback commands.",
    userPrompt: `Triage:
${JSON.stringify(triageRes.data, null, 2)}

Root-Cause Investigation:
${JSON.stringify(invRes.data, null, 2)}

Generate a minimal unified diff patch (git diff style starting with --- a/... and +++ b/...), a safe rollback command, and concrete verification steps.`,
    schema: RemediationOutputSchema,
    jsonShapeHint: `{
  "strategy": "CODE_PATCH" | "CONFIG_ROLLBACK" | "TRAFFIC_SHIFT" | "HYBRID",
  "summary": "1-2 sentences describing the fix",
  "unifiedDiff": "--- a/src/file.ts\\n+++ b/src/file.ts\\n@@ -10,4 +10,6 @@\\n- old\\n+ new",
  "rollbackCommand": "git revert ... or kubectl rollout undo ...",
  "verificationSteps": ["step 1", "step 2", "step 3"],
  "estimatedRecoveryMinutes": 8
}`,
  });

  params.onEvent({
    type: "agent_complete",
    agentId: "remediator",
    latencyMs: remRes.latencyMs,
    model: remRes.model,
    output: remRes.data,
  });

  // AGENT 4: Policy & Safety Critic
  params.onEvent({
    type: "agent_start",
    agentId: "verifier",
    agentName: "04 · Policy & Safety Critic",
    role: "Deterministic policy audit, blast-radius check & approval gating",
    toolsUsed: ["evaluateDeterministicPolicies", "blastRadiusAuditor"],
  });

  const deterministicChecks = evaluateDeterministicPolicies(
    remRes.data.unifiedDiff,
    triageRes.data.severity,
    signals.redactedSecretsCount
  );

  const verRes = await callStructuredAgent({
    systemInstruction:
      "You are a Principal Security & Reliability Reviewer. Combine the deterministic policy checks with your semantic review of the proposed diff. If any deterministic check failed, verdict MUST be BLOCKED. For SEV-1 or SEV-2, verdict MUST be HUMAN_APPROVAL_REQUIRED unless BLOCKED.",
    userPrompt: `Triage Severity: ${triageRes.data.severity}
Deterministic Policy Engine Results:
${JSON.stringify(deterministicChecks, null, 2)}

Proposed Remediation:
${JSON.stringify(remRes.data, null, 2)}`,
    schema: VerificationOutputSchema,
    jsonShapeHint: `{
  "verdict": "AUTO_READY" | "HUMAN_APPROVAL_REQUIRED" | "BLOCKED",
  "safetyScore": 91,
  "policyChecks": [{ "rule": "Rule name", "status": "PASS" | "WARN" | "FAIL", "detail": "concise evidence" }],
  "residualRisks": ["risk 1"],
  "reviewerRationale": "2 sentence executive sign-off note"
}`,
  });

  // Hard-enforce deterministic policy guardrails so the LLM can never override a FAIL
  const hasDeterministicFail = deterministicChecks.some((c) => c.status === "FAIL");
  const enforcedOutput: VerificationOutput = {
    ...verRes.data,
    verdict: hasDeterministicFail
      ? "BLOCKED"
      : triageRes.data.severity === "SEV-1" || triageRes.data.severity === "SEV-2"
        ? "HUMAN_APPROVAL_REQUIRED"
        : verRes.data.verdict,
    policyChecks: deterministicChecks,
  };

  params.onEvent({
    type: "agent_complete",
    agentId: "verifier",
    latencyMs: verRes.latencyMs,
    model: verRes.model,
    output: enforcedOutput,
  });

  const totalLatencyMs = Date.now() - runStart;
  const postmortemMarkdown = buildPostmortemMarkdown({
    runId,
    startedAt,
    totalLatencyMs,
    triage: triageRes.data,
    investigation: invRes.data,
    remediation: remRes.data,
    verification: enforcedOutput,
  });

  params.onEvent({
    type: "complete",
    runId,
    totalLatencyMs,
    postmortemMarkdown,
  });
}
