import type {
  InvestigationOutput,
  RemediationOutput,
  TriageOutput,
  VerificationOutput,
} from "./schemas";

export function buildPostmortemMarkdown(params: {
  runId: string;
  startedAt: string;
  totalLatencyMs: number;
  fingerprint?: string;
  triage: TriageOutput;
  investigation: InvestigationOutput;
  remediation: RemediationOutput;
  verification: VerificationOutput;
}): string {
  const { runId, startedAt, totalLatencyMs, fingerprint, triage, investigation, remediation, verification } = params;
  return `# Incident Postmortem — ${triage.incidentTitle}

- **Run ID:** \`${runId}\`
- **Fingerprint:** \`${fingerprint || triage.dedupeFingerprint}\`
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

export function buildSlackDigest(params: {
  runId: string;
  triage: TriageOutput;
  verification: VerificationOutput;
}): string {
  return `[${params.triage.severity}] ${params.triage.incidentTitle} (${params.runId}) — Verdict: ${params.verification.verdict} (${params.verification.safetyScore}/100). Containment: ${params.triage.immediateContainment}`;
}
