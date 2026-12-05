import assert from "node:assert/strict";
import { evaluateDeterministicPolicies } from "../src/lib/agents/policy.ts";

const safe = evaluateDeterministicPolicies(
  "--- a/a.ts\n+++ b/a.ts\n- x = 1\n+ x = 2",
  "SEV-3",
  0,
  "git revert HEAD"
);
assert.equal(safe.every((c) => c.status === "PASS"), true, "Safe SEV-3 diff with rollback should pass all rules");

const dangerous = evaluateDeterministicPolicies(
  "--- a/db.sql\n+++ b/db.sql\n+ TRUNCATE TABLE orders;",
  "SEV-1",
  0,
  ""
);
assert.equal(dangerous.find((c) => c.rule === "No Destructive Mutations")?.status, "FAIL");
assert.equal(dangerous.find((c) => c.rule === "Verified Rollback Path")?.status, "WARN");
assert.equal(dangerous.find((c) => c.rule === "Severity Approval Gate")?.status, "WARN");
console.log("PASS tests/policy.test.ts");
