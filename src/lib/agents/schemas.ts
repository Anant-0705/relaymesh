import { z } from "zod";

export const SeverityEnum = z.enum(["SEV-1", "SEV-2", "SEV-3", "SEV-4"]);

export const TriageOutputSchema = z.object({
  incidentTitle: z.string(),
  severity: SeverityEnum,
  category: z.enum([
    "Database & Persistence",
    "Auth & Security",
    "Distributed Systems / Concurrency",
    "API & Networking",
    "Memory / Resource Exhaustion",
    "CI/CD & Configuration",
  ]),
  affectedServices: z.array(z.string()).min(1),
  blastRadiusSummary: z.string(),
  immediateContainment: z.string(),
  dedupeFingerprint: z.string(),
});

export const InvestigationOutputSchema = z.object({
  rootCauseSummary: z.string(),
  suspectFiles: z.array(
    z.object({
      path: z.string(),
      lineRange: z.string(),
      reason: z.string(),
    })
  ),
  evidenceChain: z.array(z.string()).min(2),
  contributingFactors: z.array(z.string()),
  confidence: z.number().min(0).max(100),
});

export const RemediationOutputSchema = z.object({
  strategy: z.enum(["CODE_PATCH", "CONFIG_ROLLBACK", "TRAFFIC_SHIFT", "HYBRID"]),
  summary: z.string(),
  unifiedDiff: z.string(),
  rollbackCommand: z.string(),
  verificationSteps: z.array(z.string()).min(2),
  estimatedRecoveryMinutes: z.number().min(1).max(240),
});

export const VerificationOutputSchema = z.object({
  verdict: z.enum(["AUTO_READY", "HUMAN_APPROVAL_REQUIRED", "BLOCKED"]),
  safetyScore: z.number().min(0).max(100),
  policyChecks: z.array(
    z.object({
      rule: z.string(),
      status: z.enum(["PASS", "WARN", "FAIL"]),
      detail: z.string(),
    })
  ),
  residualRisks: z.array(z.string()),
  reviewerRationale: z.string(),
});

export type TriageOutput = z.infer<typeof TriageOutputSchema>;
export type InvestigationOutput = z.infer<typeof InvestigationOutputSchema>;
export type RemediationOutput = z.infer<typeof RemediationOutputSchema>;
export type VerificationOutput = z.infer<typeof VerificationOutputSchema>;

export interface LogSignals {
  lineCount: number;
  errorCount: number;
  http5xxCount: number;
  redactedSecretsCount: number;
  detectedFiles: string[];
  sanitizedLogs: string;
}

export interface GitHubContext {
  repo: string;
  recentCommits: Array<{ sha: string; message: string; author: string; date: string }>;
  prTitle?: string;
  prFiles?: Array<{ filename: string; status: string; additions: number; deletions: number }>;
  note?: string;
}

export interface AgentStepTelemetry {
  agentId: "triage" | "investigator" | "remediator" | "verifier";
  agentName: string;
  role: string;
  status: "pending" | "running" | "completed" | "error";
  latencyMs?: number;
  model?: string;
  toolsUsed?: string[];
  output?: unknown;
  error?: string;
}

export type StreamEvent =
  | { type: "init"; runId: string; startedAt: string; signals: LogSignals; github?: GitHubContext }
  | { type: "agent_start"; agentId: AgentStepTelemetry["agentId"]; agentName: string; role: string; toolsUsed: string[] }
  | { type: "agent_complete"; agentId: AgentStepTelemetry["agentId"]; latencyMs: number; model: string; output: unknown }
  | { type: "agent_error"; agentId: AgentStepTelemetry["agentId"]; error: string }
  | {
      type: "complete";
      runId: string;
      totalLatencyMs: number;
      postmortemMarkdown: string;
    };
