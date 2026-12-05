import assert from "node:assert/strict";
import { computeIncidentFingerprint } from "../src/lib/agents/fingerprint.ts";

const logA = "2026-12-06T03:14:02.118Z ERROR Redis timeout 420ms in src/cache.ts";
const logB = "2026-12-06T09:55:19.991Z ERROR Redis timeout 980ms in src/cache.ts";

const fpA = computeIncidentFingerprint(["src/cache.ts"], logA);
const fpB = computeIncidentFingerprint(["src/cache.ts"], logB);
assert.equal(fpA, fpB, "Identical errors at different timestamps/latencies must share fingerprint");
assert.ok(fpA.startsWith("inc_"), "Fingerprint must use inc_ prefix");
console.log("PASS tests/fingerprint.test.ts");
