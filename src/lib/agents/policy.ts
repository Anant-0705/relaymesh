import { MAX_DIFF_LINES_THRESHOLD } from "./constants";
import { containsSecret } from "./dlp";

export interface DeterministicPolicyResult {
  rule: string;
  status: "PASS" | "WARN" | "FAIL";
  detail: string;
}

export function evaluateDeterministicPolicies(
  unifiedDiff: string,
  severity: string,
  redactedSecretsCount: number,
  rollbackCommand?: string
): DeterministicPolicyResult[] {
  const checks: DeterministicPolicyResult[] = [];

  const hasDestructiveOps = /\b(DROP\s+TABLE|DELETE\s+FROM|rm\s+-rf|TRUNCATE\s+TABLE|--force)\b/i.test(
    unifiedDiff
  );
  checks.push({
    rule: "No Destructive Mutations",
    status: hasDestructiveOps ? "FAIL" : "PASS",
    detail: hasDestructiveOps
      ? "Detected destructive SQL/shell command in proposed remediation."
      : "No destructive DDL/shell commands found in patch diff.",
  });

  const hasSecretLeak = containsSecret(unifiedDiff);
  checks.push({
    rule: "Zero Hardcoded Secrets",
    status: hasSecretLeak ? "FAIL" : "PASS",
    detail: hasSecretLeak
      ? "Potential credential or token detected inside generated diff."
      : `Clean diff; ${redactedSecretsCount} inbound secret(s) scrubbed prior to inference.`,
  });

  const diffLines = unifiedDiff
    .split(/\r?\n/)
    .filter((l) => l.startsWith("+") || l.startsWith("-")).length;
  checks.push({
    rule: "Minimal Blast-Radius Diff",
    status: diffLines > MAX_DIFF_LINES_THRESHOLD ? "WARN" : "PASS",
    detail: `Patch touches ${diffLines} changed line(s) (threshold: <=${MAX_DIFF_LINES_THRESHOLD} lines for fast rollback).`,
  });

  if (rollbackCommand !== undefined) {
    const hasRollback = rollbackCommand.trim().length >= 6;
    checks.push({
      rule: "Verified Rollback Path",
      status: hasRollback ? "PASS" : "WARN",
      detail: hasRollback
        ? "Explicit rollback command provided for rapid recovery."
        : "No concrete rollback command provided; operator must verify manually.",
    });
  }

  checks.push({
    rule: "Severity Approval Gate",
    status: severity === "SEV-1" || severity === "SEV-2" ? "WARN" : "PASS",
    detail:
      severity === "SEV-1" || severity === "SEV-2"
        ? `${severity} incidents strictly require human-in-the-loop sign-off before execution.`
        : `${severity} severity eligible for fast-track review.`,
  });

  return checks;
}
