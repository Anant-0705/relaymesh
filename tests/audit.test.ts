import assert from "node:assert/strict";
import { createAuditRecord, verifyAuditChain } from "../src/lib/agents/audit.ts";

const r0 = createAuditRecord({ index: 0, runId: "rm_1", action: "TRIAGE", verdict: "PASS", prevHash: "GENESIS" });
const r1 = createAuditRecord({ index: 1, runId: "rm_1", action: "APPROVE", verdict: "APPROVED", prevHash: r0.hash });
assert.equal(verifyAuditChain([r0, r1]), true, "Valid hash chain should verify");

const tampered = { ...r1, verdict: "AUTO_BYPASS" };
assert.equal(verifyAuditChain([r0, tampered]), false, "Tampered audit record must fail verification");
console.log("PASS tests/audit.test.ts");
