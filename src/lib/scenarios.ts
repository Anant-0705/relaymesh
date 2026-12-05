export interface IncidentScenario {
  id: string;
  label: string;
  service: string;
  severityHint: string;
  summary: string;
  githubUrl: string;
  logs: string;
}

export const PRESET_SCENARIOS: IncidentScenario[] = [
  {
    id: "payment-idempotency",
    label: "Checkout Double-Charge Race",
    service: "payments-api",
    severityHint: "SEV-1",
    summary: "Concurrent retry storm causing duplicate charges after Redis TTL refactor.",
    githubUrl: "",
    logs: `2026-12-06T03:14:02.118Z WARN  [payments-api] High retry rate detected on POST /v2/checkout/confirm (p99=4820ms)
2026-12-06T03:14:02.409Z ERROR [payments-api] DuplicateChargeDetected: order_id=ord_98412a charged twice within 310ms
  at confirmCharge (src/services/payments/chargeProcessor.ts:84:19)
  at handleWebhookRetry (src/routes/checkout.ts:142:11)
2026-12-06T03:14:03.012Z ERROR [payments-api] Redis idempotency key lookup returned MISS for idem:ord_98412a (TTL=0s)
  at acquireIdempotencyLock (src/lib/cache/idempotency.ts:29:15)
2026-12-06T03:14:03.881Z ERROR [payments-api] HTTP 500 Internal Server Error on POST /v2/checkout/confirm (142 req/min failing)
2026-12-06T03:14:04.104Z INFO  [deploy-watcher] Recent commit 9f4c21a ("Optimize idempotency lock to non-blocking SET") deployed 11m ago
2026-12-06T03:14:04.512Z WARN  [stripe-guard] Authorization header Bearer tok_demo_redaction_test_992817263544 leaked in debug log
2026-12-06T03:14:05.002Z FATAL [payments-api] Idempotency lock race condition: SET called without NX flag, allowing concurrent workers to bypass lock`,
  },
  {
    id: "db-pool-exhaustion",
    label: "Postgres Pool Exhaustion",
    service: "orders-worker",
    severityHint: "SEV-1",
    summary: "Unclosed database transactions inside async batch loop causing 503 cascade.",
    githubUrl: "",
    logs: `2026-12-06T08:42:10.004Z WARN  [orders-worker] pg-pool waitingCount=48 totalCount=50 idleCount=0
2026-12-06T08:42:11.219Z ERROR [orders-worker] TimeoutError: Connection terminated due to connection timeout (5000ms)
  at Pool.connect (src/db/postgresPool.ts:41:14)
  at syncOrderBatch (src/workers/orderSyncWorker.ts:112:23)
2026-12-06T08:42:12.404Z ERROR [api-gateway] HTTP 503 Service Unavailable upstream=orders-worker (error_rate=64.2%)
2026-12-06T08:42:13.090Z ERROR [orders-worker] Unhandled rejection inside client.query('BEGIN'): client.release() skipped when throw occurs before COMMIT
  at syncOrderBatch (src/workers/orderSyncWorker.ts:127:9)
2026-12-06T08:42:14.778Z WARN  [k8s-hpa] Pod orders-worker-7d9c restarted (OOM / readiness probe 503)`,
  },
  {
    id: "jwt-jwks-rotation",
    label: "JWKS Key Rotation 401 Storm",
    service: "auth-edge",
    severityHint: "SEV-2",
    summary: "Stale JWKS cache rejecting newly issued tokens after automated key rotation.",
    githubUrl: "",
    logs: `2026-12-06T11:05:01.302Z INFO  [idp-rotator] Rotated active signing key to kid=k_2026_12_b
2026-12-06T11:05:18.944Z ERROR [auth-edge] JsonWebTokenError: Unable to find a signing key that matches 'k_2026_12_b'
  at verifyAccessToken (src/middleware/jwtVerifier.ts:53:17)
2026-12-06T11:05:19.221Z ERROR [auth-edge] HTTP 401 spike on /api/v1/* (38.5% of active mobile sessions rejected)
2026-12-06T11:05:20.005Z WARN  [auth-edge] JWKS cache TTL hardcoded to 86400s with no unknown-kid cache invalidation fallback
  at getSigningKey (src/lib/auth/jwksClient.ts:22:11)`,
  },
  {
    id: "k8s-oomkill-leak",
    label: "Worker OOMKill Memory Leak",
    service: "pdf-renderer",
    severityHint: "SEV-2",
    summary: "Unbounded in-memory Buffer cache causing Kubernetes pods to OOMKill every 14 minutes.",
    githubUrl: "",
    logs: `2026-12-06T14:18:01.112Z WARN  [pdf-renderer] Heap usage at 1912MB / 2048MB (93.4%) in pod pdf-renderer-6c8b9
2026-12-06T14:18:19.440Z ERROR [pdf-renderer] FATAL ERROR: Reached heap limit Allocation failed - JavaScript heap out of memory
  at cacheRenderedPdf (src/services/pdf/renderCache.ts:37:12)
  at generateInvoicePdf (src/workers/invoiceWorker.ts:68:18)
2026-12-06T14:18:20.002Z ERROR [kubelet] Container pdf-renderer terminated with ExitCode 137 (OOMKilled)
2026-12-06T14:18:21.305Z WARN  [pdf-renderer] Map<string, Buffer> cache has 4,812 entries with no maxEntries or LRU eviction configured`,
  },
];
