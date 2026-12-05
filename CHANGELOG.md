# Changelog

## [1.2.0] - 2026-12-05
### Added
- Modular pre-inference DLP engine (`src/lib/agents/dlp.ts`) with JWT, AWS, GitHub, GCP, Bearer, DB password, and PEM key redaction.
- Deterministic SHA-256 incident fingerprinting (`src/lib/agents/fingerprint.ts`) and tamper-evident audit ledger (`src/lib/agents/audit.ts`).
- Sliding-window rate limiter on `POST /api/orchestrate` and `GET /api/scenarios` catalog endpoint.
- 4th production scenario preset (Kubernetes OOMKill memory leak).
- Modular UI decomposition (`DiffViewer`, `AgentDagGrid`, `SignalSummaryCard`, `PolicyAuditCard`, `ArchitectureStrip`).
- 7 unit test suites and GitHub Actions CI workflow (`.github/workflows/ci.yml`).
- Architecture, API, Security, and Policy documentation (`docs/`).

## [1.1.0] - 2026-12-05
### Security
- Upgraded Next.js to `16.5.0` (Turbopack) to patch CVE-2025-66478 and pass Vercel production deployment checks.

## [1.0.0] - 2026-12-05
### Added
- Initial RelayMesh 4-agent incident & release orchestrator with SSE streaming and deterministic policy guardrails.
