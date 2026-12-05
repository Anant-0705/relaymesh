import assert from "node:assert/strict";
import { buildPostmortemMarkdown, buildSlackDigest } from "../src/lib/agents/postmortem.ts";

const triage = {
  incidentTitle: "Checkout Idempotency Race",
  severity: "SEV-1" as const,
  category: "Distributed Systems / Concurrency" as const,
  affectedServices: ["payments-api"],
  blastRadiusSummary: "142 req/min failing",
  immediateContainment: "Enable Redis NX lock",
  dedupeFingerprint: "inc_demo",
};
const investigation = {
  rootCauseSummary: "SET called without NX",
  suspectFiles: [{ path: "src/idempotency.ts", lineRange: "29", reason: "Missing NX" }],
  evidenceChain: ["Log line 1", "Log line 2"],
  contributingFactors: ["Recent deploy"],
  confidence: 95,
};
const remediation = {
  strategy: "CODE_PATCH" as const,
  summary: "Add NX flag",
  unifiedDiff: "- set(k)\n+ set(k, { NX: true })",
  rollbackCommand: "git revert 9f4c21a",
  verificationSteps: ["Run unit tests", "Verify lock contention"],
  estimatedRecoveryMinutes: 5,
};
const verification = {
  verdict: "HUMAN_APPROVAL_REQUIRED" as const,
  safetyScore: 94,
  policyChecks: [{ rule: "No Destructive Mutations", status: "PASS" as const, detail: "Clean" }],
  residualRisks: ["Retry queue drain"],
  reviewerRationale: "Safe minimal patch.",
};

const md = buildPostmortemMarkdown({
  runId: "rm_test",
  startedAt: "2026-12-06T00:00:00Z",
  totalLatencyMs: 9500,
  triage,
  investigation,
  remediation,
  verification,
});
assert.ok(md.includes("# Incident Postmortem — Checkout Idempotency Race"));
assert.ok(md.includes("git revert 9f4c21a"));

const slack = buildSlackDigest({ runId: "rm_test", triage, verification });
assert.ok(slack.includes("[SEV-1]"));
console.log("PASS tests/postmortem.test.ts");
