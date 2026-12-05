import assert from "node:assert/strict";
import { evaluateDeterministicPolicies, extractLogSignals } from "../src/lib/agents/tools.ts";
import { PRESET_SCENARIOS } from "../src/lib/scenarios.ts";

console.log("Running RelayMesh deterministic verification suite...");

// 1. Secret redaction & signal extraction
const paymentLogs = PRESET_SCENARIOS[0].logs;
const signals = extractLogSignals(paymentLogs);
assert.ok(signals.lineCount >= 7, "Should parse all log lines");
assert.ok(signals.errorCount >= 4, "Should detect error/fatal lines");
assert.ok(signals.http5xxCount >= 1, "Should detect HTTP 500 spike");
assert.equal(signals.redactedSecretsCount, 1, "Should redact leaked Bearer token before LLM inference");
assert.ok(!signals.sanitizedLogs.includes("tok_demo_redaction_test"), "Raw secret must not survive sanitization");
assert.ok(signals.detectedFiles.includes("src/services/payments/chargeProcessor.ts"), "Should extract file path");

// 2. Deterministic policy engine — safe diff
const safeChecks = evaluateDeterministicPolicies(
  "--- a/src/lib/cache/idempotency.ts\n+++ b/src/lib/cache/idempotency.ts\n@@ -28,1 +28,1 @@\n- await redis.set(key, '1', { EX: 300 });\n+ await redis.set(key, '1', { NX: true, EX: 300 });",
  "SEV-1",
  1
);
assert.equal(safeChecks.find((c) => c.rule === "No Destructive Mutations")?.status, "PASS");
assert.equal(safeChecks.find((c) => c.rule === "Zero Hardcoded Secrets")?.status, "PASS");
assert.equal(safeChecks.find((c) => c.rule === "Severity Approval Gate")?.status, "WARN");

// 3. Deterministic policy engine — destructive diff must FAIL
const unsafeChecks = evaluateDeterministicPolicies(
  "--- a/migrate.sql\n+++ b/migrate.sql\n+ DROP TABLE payments;",
  "SEV-3",
  0
);
assert.equal(unsafeChecks.find((c) => c.rule === "No Destructive Mutations")?.status, "FAIL");

console.log("ALL DETERMINISTIC CHECKS PASSED (3/3 suites).");
