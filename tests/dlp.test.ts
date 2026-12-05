import assert from "node:assert/strict";
import { containsSecret, redactSecrets } from "../src/lib/agents/dlp.ts";

const sample = [
  "WARN auth=Bearer demo_token_value_1234567890",
  "ERR db=postgres://admin:supersecret99@db.internal:5432/prod",
  "DEBUG jwt=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTYifQ.signaturepart",
].join("\n");

const res = redactSecrets(sample);
assert.equal(res.redactedCount, 3, "Should redact Bearer, DB Password, and JWT");
assert.ok(!res.sanitized.includes("supersecret99"), "DB password must be scrubbed");
assert.ok(!res.sanitized.includes("demo_token_value"), "Bearer token must be scrubbed");
assert.equal(containsSecret(res.sanitized), false, "Sanitized output must contain zero secrets");
console.log("PASS tests/dlp.test.ts");
