import assert from "node:assert/strict";
import { SlidingWindowRateLimiter } from "../src/lib/agents/rateLimit.ts";

const limiter = new SlidingWindowRateLimiter(2);
const t0 = 1_000_000;
assert.equal(limiter.check("1.2.3.4", t0).allowed, true);
assert.equal(limiter.check("1.2.3.4", t0 + 1000).allowed, true);
const blocked = limiter.check("1.2.3.4", t0 + 2000);
assert.equal(blocked.allowed, false);
assert.ok(blocked.retryAfterSec >= 1);
assert.equal(limiter.check("1.2.3.4", t0 + 61_000).allowed, true, "Window should reset after 60s");
console.log("PASS tests/rateLimit.test.ts");
